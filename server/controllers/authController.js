import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, ROLES, REGIONS } from "../models/User.js";
import { signToken } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeDoc } from "../utils/serialize.js";
import { normalizeIndianPhone } from "../utils/formatters.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";

export const loginSchema = z.object({
  email: z.string().email("Valid email is required."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Valid email is required."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: z.enum(ROLES).optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  region: z.enum(REGIONS).optional(),
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
  if (!user) {
    throw new AppError(401, "Invalid email or password.");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "Invalid email or password.");
  }

  user.lastSeen = new Date();
  await user.save();

  const token = signToken(user);
  res.json({
    token,
    user: serializeDoc(user),
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, jobTitle, department, phone, city, state, region } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(409, "An account with this email already exists.");
  }

  // Always default to Employee unless an authenticated Admin explicitly requests another role.
  const assignedRole = req.user && req.user.role === "Admin" && role ? role : "Employee";

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: assignedRole,
    jobTitle: jobTitle?.trim() || "Sales Executive",
    department: department?.trim() || "Sales",
    phone: normalizeIndianPhone(phone) || "+91 98200 10001",
    city: city?.trim() || "Mumbai",
    state: state?.trim() || "Maharashtra",
    region: region || "West",
    lastSeen: new Date(),
  });

  await logActivity({
    actor: req.user || user,
    action: "employee:created",
    entityType: "Employee",
    entityId: user._id,
    description: `New ${user.role} account registered for ${user.name}`,
  });

  await createNotification({
    recipient: null,
    title: "New Team Member Joined",
    message: `${user.name} (${user.role}) registered on BizPulse CRM.`,
    type: "info",
    entityType: "Employee",
    entityId: String(user._id),
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: serializeDoc(user),
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: serializeDoc(req.user) });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { lastSeen: new Date() });
  }
  res.json({ ok: true });
});
