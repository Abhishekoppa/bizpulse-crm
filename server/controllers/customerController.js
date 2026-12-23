import { z } from "zod";
import { Customer, CUSTOMER_STATUSES } from "../models/Customer.js";
import { Company } from "../models/Company.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, isValidGSTIN, normalizeGSTIN, normalizeIndianPhone } from "../utils/formatters.js";
import { cleanOptionalObjectId, serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";
import { broadcastDashboardUpdate } from "../services/analyticsService.js";
import { emitEvent } from "../socket/index.js";

const gstinField = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? v.trim().toUpperCase() : ""))
  .refine((v) => !v || isValidGSTIN(v), {
    message: "Invalid GSTIN format (15-character Indian GSTIN expected).",
  });

export const customerCreateSchema = z.object({
  name: z.string().min(2, "Customer name is required."),
  email: z.string().email("Valid email is required."),
  phone: z.string().min(10, "Valid Indian phone number is required."),
  company: z.string().optional().nullable(),
  companyName: z.string().optional(),
  gstin: gstinField,
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  status: z.enum(CUSTOMER_STATUSES).optional(),
  jobTitle: z.string().optional(),
  notes: z.string().optional(),
});

export const customerUpdateSchema = customerCreateSchema.partial();

export const listCustomers = asyncHandler(async (req, res) => {
  const { search, q, status, state, city, limit = 100, page = 1 } = req.query;
  const filter = {};

  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [
      { name: rx },
      { email: rx },
      { phone: rx },
      { companyName: rx },
      { city: rx },
      { gstin: rx },
    ];
  }
  if (status) filter.status = String(status);
  if (state) filter.state = new RegExp(`^${escapeRegex(state)}$`, "i");
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, "i");

  const lim = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;

  const [items, total] = await Promise.all([
    Customer.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .populate("company", "name city state industry gstin"),
    Customer.countDocuments(filter),
  ]);

  res.json({ data: items.map(serializeDoc), total });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id).populate(
    "company",
    "name city state industry gstin"
  );
  if (!customer) throw new AppError(404, "Customer not found.");
  res.json({ data: serializeDoc(customer) });
});

export const createCustomer = asyncHandler(async (req, res) => {
  const companyId = cleanOptionalObjectId(req.body.company);
  let companyName = req.body.companyName || "";
  if (companyId && !companyName) {
    const comp = await Company.findById(companyId).select("name");
    if (comp) companyName = comp.name;
  }

  const created = await Customer.create({
    ...req.body,
    company: companyId,
    companyName,
    gstin: normalizeGSTIN(req.body.gstin),
    phone: normalizeIndianPhone(req.body.phone),
    country: req.body.country || "India",
  });

  const customer = await Customer.findById(created._id).populate(
    "company",
    "name city state industry gstin"
  );
  const payload = serializeDoc(customer);

  emitEvent("customer:created", payload);
  await logActivity({
    actor: req.user,
    action: "customer:created",
    entityType: "Customer",
    entityId: customer._id,
    description: `Registered customer "${customer.name}"${companyName ? ` (${companyName})` : ""}`,
  });
  await createNotification({
    recipient: null,
    title: "New Customer Registered",
    message: `${customer.name} from ${customer.city}, ${customer.state} joined BizPulse.`,
    type: "customer",
    entityType: "Customer",
    entityId: String(customer._id),
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if ("gstin" in updates) updates.gstin = normalizeGSTIN(updates.gstin);
  if ("phone" in updates) updates.phone = normalizeIndianPhone(updates.phone);
  if ("company" in updates) {
    updates.company = cleanOptionalObjectId(updates.company);
    if (updates.company && !updates.companyName) {
      const comp = await Company.findById(updates.company).select("name");
      if (comp) updates.companyName = comp.name;
    }
  }

  const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate("company", "name city state industry gstin");

  if (!customer) throw new AppError(404, "Customer not found.");
  const payload = serializeDoc(customer);

  emitEvent("customer:updated", payload);
  await logActivity({
    actor: req.user,
    action: "customer:updated",
    entityType: "Customer",
    entityId: customer._id,
    description: `Updated customer "${customer.name}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ data: payload });
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findByIdAndDelete(req.params.id);
  if (!customer) throw new AppError(404, "Customer not found.");

  const id = String(customer._id);
  emitEvent("customer:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "customer:deleted",
    entityType: "Customer",
    entityId: id,
    description: `Deleted customer "${customer.name}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: { id, deleted: true } });
});
