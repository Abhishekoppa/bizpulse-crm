import { z } from "zod";
import { Lead, LEAD_STAGES } from "../models/Lead.js";
import { Customer } from "../models/Customer.js";
import { Sale } from "../models/Sale.js";
import { REGIONS } from "../models/User.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, formatINR, normalizeIndianPhone } from "../utils/formatters.js";
import { cleanOptionalObjectId, serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";
import { broadcastDashboardUpdate } from "../services/analyticsService.js";
import { emitEvent } from "../socket/index.js";

export const leadCreateSchema = z.object({
  title: z.string().min(2, "Lead title is required."),
  contactName: z.string().min(2, "Contact name is required."),
  companyName: z.string().optional(),
  email: z.string().email("Valid email is required."),
  phone: z.string().min(10, "Valid Indian phone number is required."),
  value: z.coerce.number().min(0).optional(),
  stage: z.enum(LEAD_STAGES).optional(),
  source: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  region: z.enum(REGIONS).optional(),
  assignedTo: z.string().optional().nullable(),
  notes: z.string().optional(),
});

export const leadUpdateSchema = leadCreateSchema.partial();

export const listLeads = asyncHandler(async (req, res) => {
  const { search, q, stage, region, assignedTo, limit = 100, page = 1 } = req.query;
  const filter = {};

  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [
      { title: rx },
      { contactName: rx },
      { companyName: rx },
      { email: rx },
      { city: rx },
    ];
  }
  if (stage) filter.stage = String(stage);
  if (region) filter.region = String(region);
  if (assignedTo) filter.assignedTo = String(assignedTo);

  const lim = Math.min(Math.max(Number(limit) || 100, 1), 200);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * lim;

  const [items, total] = await Promise.all([
    Lead.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .populate("assignedTo", "name email role avatarUrl region"),
    Lead.countDocuments(filter),
  ]);

  res.json({ data: items.map(serializeDoc), total });
});

export const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id).populate(
    "assignedTo",
    "name email role avatarUrl region"
  );
  if (!lead) throw new AppError(404, "Lead not found.");
  res.json({ data: serializeDoc(lead) });
});

export const createLead = asyncHandler(async (req, res) => {
  const created = await Lead.create({
    ...req.body,
    phone: normalizeIndianPhone(req.body.phone),
    assignedTo: cleanOptionalObjectId(req.body.assignedTo) || req.user._id,
  });
  const lead = await Lead.findById(created._id).populate(
    "assignedTo",
    "name email role avatarUrl region"
  );
  const payload = serializeDoc(lead);

  emitEvent("lead:created", payload);
  await logActivity({
    actor: req.user,
    action: "lead:created",
    entityType: "Lead",
    entityId: lead._id,
    description: `Created lead "${lead.title}" (${formatINR(lead.value)}, ${lead.region} zone)`,
  });
  await createNotification({
    recipient: lead.assignedTo?._id || null,
    title: "New Lead Assigned",
    message: `"${lead.title}" from ${lead.companyName || lead.contactName} (${formatINR(lead.value)}).`,
    type: "lead",
    entityType: "Lead",
    entityId: String(lead._id),
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const updateLead = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if ("phone" in updates) updates.phone = normalizeIndianPhone(updates.phone);
  if ("assignedTo" in updates) updates.assignedTo = cleanOptionalObjectId(updates.assignedTo);

  const lead = await Lead.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate("assignedTo", "name email role avatarUrl region");

  if (!lead) throw new AppError(404, "Lead not found.");
  const payload = serializeDoc(lead);

  emitEvent("lead:updated", payload);
  await logActivity({
    actor: req.user,
    action: "lead:updated",
    entityType: "Lead",
    entityId: lead._id,
    description: `Updated lead "${lead.title}" (stage: ${lead.stage})`,
  });
  await broadcastDashboardUpdate();

  res.json({ data: payload });
});

export const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) throw new AppError(404, "Lead not found.");

  const id = String(lead._id);
  emitEvent("lead:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "lead:deleted",
    entityType: "Lead",
    entityId: id,
    description: `Deleted lead "${lead.title}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: { id, deleted: true } });
});

export const convertLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) throw new AppError(404, "Lead not found.");
  if (lead.stage === "Won" && lead.convertedCustomer) {
    throw new AppError(400, "Lead has already been converted.");
  }

  const createDeal = req.body?.createDeal !== false;
  const dealStatus = req.body?.dealStatus === "Open" ? "Open" : "Won";

  const customer = await Customer.create({
    name: lead.contactName,
    email: lead.email,
    phone: lead.phone,
    companyName: lead.companyName,
    city: lead.city,
    state: lead.state,
    country: "India",
    status: "Active",
    jobTitle: "Key Contact",
    notes: `Converted from lead: ${lead.title}`,
    isDemoData: lead.isDemoData,
  });

  let sale = null;
  if (createDeal) {
    sale = await Sale.create({
      title: lead.title,
      amount: lead.value || 0,
      companyName: lead.companyName,
      customer: customer._id,
      status: dealStatus,
      closeDate: new Date(),
      region: lead.region,
      owner: lead.assignedTo || req.user._id,
      notes: `Converted from lead ${lead.title}`,
      isDemoData: lead.isDemoData,
    });
  }

  lead.stage = "Won";
  lead.convertedCustomer = customer._id;
  if (sale) lead.convertedSale = sale._id;
  await lead.save();

  const populatedLead = await Lead.findById(lead._id).populate(
    "assignedTo",
    "name email role avatarUrl region"
  );
  const leadPayload = serializeDoc(populatedLead);
  const customerPayload = serializeDoc(customer);
  const salePayload = sale ? serializeDoc(sale) : null;

  emitEvent("lead:updated", leadPayload);
  emitEvent("customer:created", customerPayload);
  if (salePayload) emitEvent("sale:created", salePayload);

  await logActivity({
    actor: req.user,
    action: "lead:converted",
    entityType: "Lead",
    entityId: lead._id,
    description: `Converted lead "${lead.title}" to Customer "${customer.name}"${sale ? ` and ${dealStatus} Deal (${formatINR(sale.amount)})` : ""}`,
  });
  await createNotification({
    recipient: null,
    title: "Lead Converted to Customer!",
    message: `"${lead.title}" converted by ${req.user.name}${sale ? ` — ${formatINR(sale.amount)} deal created` : ""}.`,
    type: "success",
    entityType: "Lead",
    entityId: String(lead._id),
  });
  await broadcastDashboardUpdate();

  res.json({
    data: {
      lead: leadPayload,
      customer: customerPayload,
      sale: salePayload,
    },
  });
});
