import { z } from "zod";
import { Event } from "../models/Event.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { emitEvent } from "../socket/index.js";

export const eventCreateSchema = z.object({
  title: z.string().min(2, "Event title is required."),
  description: z.string().optional(),
  color: z.string().optional(),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()).optional(),
});

export const listEvents = asyncHandler(async (_req, res) => {
  const items = await Event.find()
    .sort({ startDate: 1 })
    .populate("createdBy", "name email role");
  res.json({ data: items.map(serializeDoc), total: items.length });
});

export const createEvent = asyncHandler(async (req, res) => {
  const start = new Date(req.body.startDate);
  const end = req.body.endDate ? new Date(req.body.endDate) : start;

  const created = await Event.create({
    title: req.body.title,
    description: req.body.description || "",
    color: req.body.color || "#1D4ED8",
    startDate: start,
    endDate: end,
    createdBy: req.user._id,
  });

  const event = await Event.findById(created._id).populate("createdBy", "name email role");
  const payload = serializeDoc(event);

  emitEvent("event:created", payload);
  await logActivity({
    actor: req.user,
    action: "event:created",
    entityType: "Event",
    entityId: event._id,
    description: `Scheduled event "${event.title}"`,
  });

  res.status(201).json({ data: payload });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) throw new AppError(404, "Event not found.");

  const id = String(event._id);
  emitEvent("event:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "event:deleted",
    entityType: "Event",
    entityId: id,
    description: `Removed event "${event.title}"`,
  });

  res.json({ ok: true, data: { id, deleted: true } });
});
