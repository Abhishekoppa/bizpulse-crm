import { z } from "zod";
import { Company } from "../models/Company.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, formatINR, isValidGSTIN, normalizeGSTIN, normalizeIndianPhone } from "../utils/formatters.js";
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

export const companyCreateSchema = z.object({
  name: z.string().min(2, "Company name is required."),
  gstin: gstinField,
  industry: z.string().optional(),
  companySize: z.string().optional(),
  businessType: z.enum(["B2B", "B2C", "B2G", "Enterprise", "SMB"]).optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  website: z.string().optional(),
  phone: z.string().optional(),
  totalRevenue: z.coerce.number().min(0).optional(),
  salesOwner: z.string().optional().nullable(),
});

export const companyUpdateSchema = companyCreateSchema.partial();

export const listCompanies = asyncHandler(async (req, res) => {
  const { search, q, city, state, industry, limit = 100, page = 1 } = req.query;
  const filter = {};

  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [{ name: rx }, { industry: rx }, { city: rx }, { state: rx }, { gstin: rx }];
  }
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  if (state) filter.state = new RegExp(`^${escapeRegex(state)}$`, "i");
  if (industry) filter.industry = new RegExp(escapeRegex(industry), "i");

  const lim = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;

  const [items, total] = await Promise.all([
    Company.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .populate("salesOwner", "name email role avatarUrl"),
    Company.countDocuments(filter),
  ]);

  res.json({ data: items.map(serializeDoc), total });
});

export const getCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).populate(
    "salesOwner",
    "name email role avatarUrl"
  );
  if (!company) throw new AppError(404, "Company not found.");
  res.json({ data: serializeDoc(company) });
});

export const createCompany = asyncHandler(async (req, res) => {
  const body = {
    ...req.body,
    country: req.body.country || "India",
    gstin: normalizeGSTIN(req.body.gstin),
    phone: normalizeIndianPhone(req.body.phone),
    salesOwner: cleanOptionalObjectId(req.body.salesOwner) || req.user._id,
  };

  const created = await Company.create(body);
  const company = await Company.findById(created._id).populate(
    "salesOwner",
    "name email role avatarUrl"
  );
  const payload = serializeDoc(company);

  emitEvent("company:created", payload);
  await logActivity({
    actor: req.user,
    action: "company:created",
    entityType: "Company",
    entityId: company._id,
    description: `Added company "${company.name}" (${company.city}, ${company.state}) — ${formatINR(company.totalRevenue)}`,
  });
  await createNotification({
    recipient: null,
    title: "New Company Added",
    message: `${req.user.name} added ${company.name} in ${company.city}.`,
    type: "info",
    entityType: "Company",
    entityId: String(company._id),
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const updateCompany = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if ("gstin" in updates) updates.gstin = normalizeGSTIN(updates.gstin);
  if ("phone" in updates) updates.phone = normalizeIndianPhone(updates.phone);
  if ("salesOwner" in updates) updates.salesOwner = cleanOptionalObjectId(updates.salesOwner);
  if ("country" in updates && !updates.country) updates.country = "India";

  const company = await Company.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate("salesOwner", "name email role avatarUrl");

  if (!company) throw new AppError(404, "Company not found.");
  const payload = serializeDoc(company);

  emitEvent("company:updated", payload);
  await logActivity({
    actor: req.user,
    action: "company:updated",
    entityType: "Company",
    entityId: company._id,
    description: `Updated company "${company.name}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ data: payload });
});

export const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findByIdAndDelete(req.params.id);
  if (!company) throw new AppError(404, "Company not found.");

  const id = String(company._id);
  emitEvent("company:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "company:deleted",
    entityType: "Company",
    entityId: id,
    description: `Deleted company "${company.name}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: { id, deleted: true } });
});
