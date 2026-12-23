import { z } from "zod";
import { Sale, SALE_STATUSES } from "../models/Sale.js";
import { Company } from "../models/Company.js";
import { REGIONS } from "../models/User.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, formatINR } from "../utils/formatters.js";
import { cleanOptionalObjectId, serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";
import { broadcastDashboardUpdate } from "../services/analyticsService.js";
import { emitEvent } from "../socket/index.js";

export const saleCreateSchema = z.object({
  title: z.string().min(2, "Deal title is required."),
  amount: z.coerce.number().min(0, "Amount must be non-negative."),
  company: z.string().optional().nullable(),
  companyName: z.string().optional(),
  customer: z.string().optional().nullable(),
  status: z.enum(SALE_STATUSES).optional(),
  closeDate: z.string().or(z.date()).optional(),
  region: z.enum(REGIONS).optional(),
  owner: z.string().optional().nullable(),
  notes: z.string().optional(),
});

export const saleUpdateSchema = saleCreateSchema.partial();

export const listSales = asyncHandler(async (req, res) => {
  const { search, q, status, region, owner, limit = 100, page = 1 } = req.query;
  const filter = {};

  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [{ title: rx }, { companyName: rx }, { region: rx }];
  }
  if (status) filter.status = String(status);
  if (region) filter.region = String(region);
  if (owner) filter.owner = String(owner);

  const lim = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;

  const [items, total] = await Promise.all([
    Sale.find(filter)
      .sort({ closeDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .populate("company", "name city state")
      .populate("customer", "name email phone")
      .populate("owner", "name email role avatarUrl region"),
    Sale.countDocuments(filter),
  ]);

  res.json({ data: items.map(serializeDoc), total });
});

export const getSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate("company", "name city state")
    .populate("customer", "name email phone")
    .populate("owner", "name email role avatarUrl region");
  if (!sale) throw new AppError(404, "Sale not found.");
  res.json({ data: serializeDoc(sale) });
});

export const createSale = asyncHandler(async (req, res) => {
  const companyId = cleanOptionalObjectId(req.body.company);
  let companyName = req.body.companyName || "";
  if (companyId && !companyName) {
    const comp = await Company.findById(companyId).select("name");
    if (comp) companyName = comp.name;
  }

  const created = await Sale.create({
    ...req.body,
    company: companyId,
    companyName,
    customer: cleanOptionalObjectId(req.body.customer),
    owner: cleanOptionalObjectId(req.body.owner) || req.user._id,
    closeDate: req.body.closeDate ? new Date(req.body.closeDate) : new Date(),
  });

  const sale = await Sale.findById(created._id)
    .populate("company", "name city state")
    .populate("customer", "name email phone")
    .populate("owner", "name email role avatarUrl region");
  const payload = serializeDoc(sale);

  emitEvent("sale:created", payload);
  await logActivity({
    actor: req.user,
    action: sale.status === "Won" ? "sale:won" : "sale:created",
    entityType: "Sale",
    entityId: sale._id,
    description: `${sale.status === "Won" ? "Closed deal" : "Created deal"} "${sale.title}" worth ${formatINR(sale.amount)} (${sale.region} zone)`,
  });
  await createNotification({
    recipient: null,
    title: sale.status === "Won" ? "Deal Won!" : "New Deal Added",
    message: `"${sale.title}" (${formatINR(sale.amount)}) — ${sale.status} by ${req.user.name}.`,
    type: sale.status === "Won" ? "success" : "sale",
    entityType: "Sale",
    entityId: String(sale._id),
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const updateSale = asyncHandler(async (req, res) => {
  const existing = await Sale.findById(req.params.id);
  if (!existing) throw new AppError(404, "Sale not found.");

  const updates = { ...req.body };
  if ("company" in updates) {
    updates.company = cleanOptionalObjectId(updates.company);
    if (updates.company && !updates.companyName) {
      const comp = await Company.findById(updates.company).select("name");
      if (comp) updates.companyName = comp.name;
    }
  }
  if ("customer" in updates) updates.customer = cleanOptionalObjectId(updates.customer);
  if ("owner" in updates) updates.owner = cleanOptionalObjectId(updates.owner);
  if ("closeDate" in updates && updates.closeDate) {
    updates.closeDate = new Date(updates.closeDate);
  }

  const sale = await Sale.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
    .populate("company", "name city state")
    .populate("customer", "name email phone")
    .populate("owner", "name email role avatarUrl region");
  const payload = serializeDoc(sale);

  const justWon = existing.status !== "Won" && sale.status === "Won";
  emitEvent("sale:updated", payload);
  await logActivity({
    actor: req.user,
    action: justWon ? "sale:won" : "sale:updated",
    entityType: "Sale",
    entityId: sale._id,
    description: justWon
      ? `Closed deal "${sale.title}" as Won worth ${formatINR(sale.amount)}`
      : `Updated deal "${sale.title}" (status: ${sale.status})`,
  });
  if (justWon) {
    await createNotification({
      recipient: null,
      title: "Deal Closed as Won!",
      message: `${req.user.name} closed "${sale.title}" for ${formatINR(sale.amount)}.`,
      type: "success",
      entityType: "Sale",
      entityId: String(sale._id),
    });
  }
  await broadcastDashboardUpdate();

  res.json({ data: payload });
});

export const deleteSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findByIdAndDelete(req.params.id);
  if (!sale) throw new AppError(404, "Sale not found.");

  const id = String(sale._id);
  emitEvent("sale:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "sale:deleted",
    entityType: "Sale",
    entityId: id,
    description: `Deleted deal "${sale.title}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: { id, deleted: true } });
});
