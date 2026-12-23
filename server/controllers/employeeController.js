import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, ROLES, REGIONS } from "../models/User.js";
import { Task } from "../models/Task.js";
import { Sale } from "../models/Sale.js";
import { Activity } from "../models/Activity.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, normalizeIndianPhone } from "../utils/formatters.js";
import { serializeDoc } from "../utils/serialize.js";
import { isUserOnline } from "../services/presenceService.js";
import { logActivity } from "../services/activityService.js";
import { emitEvent } from "../socket/index.js";

export const employeeCreateSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.string().email("Valid email is required."),
  password: z.string().min(6, "Password must be at least 6 characters.").optional(),
  role: z.enum(ROLES).optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  region: z.enum(REGIONS).optional(),
});

export const employeeUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(ROLES).optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  region: z.enum(REGIONS).optional(),
  password: z.string().min(6).optional(),
});

export const listEmployees = asyncHandler(async (req, res) => {
  const { search, q, role, region } = req.query;
  const filter = {};
  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [{ name: rx }, { email: rx }, { jobTitle: rx }, { department: rx }, { city: rx }];
  }
  if (role) filter.role = String(role);
  if (region) filter.region = String(region);

  const [users, taskStats, salesStats] = await Promise.all([
    User.find(filter).sort({ role: 1, name: 1 }),
    Task.aggregate([
      { $match: { assignee: { $ne: null } } },
      { $group: { _id: "$assignee", count: { $sum: 1 } } },
    ]),
    Sale.aggregate([
      { $match: { status: "Won", owner: { $ne: null } } },
      { $group: { _id: "$owner", total: { $sum: "$amount" }, deals: { $sum: 1 } } },
    ]),
  ]);

  const taskMap = new Map(taskStats.map((t) => [String(t._id), t.count]));
  const salesMap = new Map(salesStats.map((s) => [String(s._id), s]));

  const data = users.map((u) => {
    const s = serializeDoc(u);
    const id = String(u._id);
    const saleInfo = salesMap.get(id) || { total: 0, deals: 0 };
    return {
      ...s,
      isOnline: isUserOnline(id) || Boolean(u.isOnline),
      assignedTasksCount: taskMap.get(id) || 0,
      salesTotal: saleInfo.total,
      dealsClosed: saleInfo.deals,
    };
  });

  res.json({ data, total: data.length });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError(404, "Employee not found.");

  const [tasks, salesAgg, recentActivities] = await Promise.all([
    Task.find({ assignee: user._id }).sort({ dueDate: 1 }).limit(20),
    Sale.aggregate([
      { $match: { status: "Won", owner: user._id } },
      { $group: { _id: "$owner", total: { $sum: "$amount" }, deals: { $sum: 1 } } },
    ]),
    Activity.find({ actor: user._id }).sort({ createdAt: -1 }).limit(15),
  ]);

  const id = String(user._id);
  const saleInfo = salesAgg[0] || { total: 0, deals: 0 };

  res.json({
    data: {
      ...serializeDoc(user),
      isOnline: isUserOnline(id) || Boolean(user.isOnline),
      assignedTasksCount: tasks.length,
      salesTotal: saleInfo.total,
      dealsClosed: saleInfo.deals,
      assignedTasks: tasks.map(serializeDoc),
      recentActivities: recentActivities.map(serializeDoc),
    },
  });
});

export const createEmployee = asyncHandler(async (req, res) => {
  const { name, email, password, role, jobTitle, department, phone, city, state, region } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new AppError(409, "An employee with this email already exists.");

  // Only Admin can create Admin accounts
  const assignedRole =
    role === "Admin" && req.user.role !== "Admin" ? "Manager" : role || "Employee";

  const passwordHash = await bcrypt.hash(password || "BizPulse@123", 10);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: assignedRole,
    jobTitle: jobTitle?.trim() || "Sales Executive",
    department: department?.trim() || "Sales",
    phone: normalizeIndianPhone(phone) || "+91 98200 10002",
    city: city?.trim() || "Mumbai",
    state: state?.trim() || "Maharashtra",
    region: region || "West",
    lastSeen: new Date(),
  });

  const payload = {
    ...serializeDoc(user),
    isOnline: false,
    assignedTasksCount: 0,
    salesTotal: 0,
    dealsClosed: 0,
  };

  emitEvent("employee:created", payload);
  await logActivity({
    actor: req.user,
    action: "employee:created",
    entityType: "Employee",
    entityId: user._id,
    description: `Added employee "${user.name}" (${user.role})`,
  });

  res.status(201).json({ data: payload });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const isSelf = String(req.user._id) === String(targetId);

  if (req.user.role === "Employee" && !isSelf) {
    throw new AppError(403, "Employees can only update their own profile.");
  }

  const updates = { ...req.body };

  // Role changes require Admin
  if ("role" in updates) {
    if (req.user.role !== "Admin") {
      delete updates.role;
    }
  }

  if ("phone" in updates) {
    updates.phone = normalizeIndianPhone(updates.phone);
  }
  if (updates.password) {
    updates.passwordHash = await bcrypt.hash(updates.password, 10);
    delete updates.password;
  }

  const user = await User.findByIdAndUpdate(targetId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) throw new AppError(404, "Employee not found.");

  const payload = {
    ...serializeDoc(user),
    isOnline: isUserOnline(String(user._id)) || Boolean(user.isOnline),
  };

  emitEvent("employee:updated", payload);
  await logActivity({
    actor: req.user,
    action: "employee:updated",
    entityType: "Employee",
    entityId: user._id,
    description: `Updated profile for "${user.name}"`,
  });

  res.json({ data: payload });
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) {
    throw new AppError(400, "You cannot delete your own account.");
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError(404, "Employee not found.");

  const id = String(user._id);
  emitEvent("employee:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "employee:deleted",
    entityType: "Employee",
    entityId: id,
    description: `Removed employee "${user.name}"`,
  });

  res.json({ ok: true, data: { id, deleted: true } });
});
