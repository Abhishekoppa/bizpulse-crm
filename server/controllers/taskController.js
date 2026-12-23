import { z } from "zod";
import { Task, TASK_PRIORITIES, TASK_STATUSES } from "../models/Task.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/formatters.js";
import { cleanOptionalObjectId, serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";
import { broadcastDashboardUpdate } from "../services/analyticsService.js";
import { emitEvent } from "../socket/index.js";

export const taskCreateSchema = z.object({
  title: z.string().min(2, "Task title is required."),
  description: z.string().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: z.string().or(z.date()).optional().nullable(),
  assignee: z.string().optional().nullable(),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const listTasks = asyncHandler(async (req, res) => {
  const { search, q, status, priority, assignee, limit = 200 } = req.query;
  const filter = {};

  const queryText = search || q;
  if (queryText) {
    const rx = new RegExp(escapeRegex(queryText), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (status) filter.status = String(status);
  if (priority) filter.priority = String(priority);
  if (assignee) filter.assignee = String(assignee);

  const lim = Math.min(Math.max(Number(limit) || 200, 1), 500);
  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1 })
      .limit(lim)
      .populate("assignee", "name email role avatarUrl department")
      .populate("createdBy", "name email role"),
    Task.countDocuments(filter),
  ]);

  res.json({ data: items.map(serializeDoc), total });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate("assignee", "name email role avatarUrl department")
    .populate("createdBy", "name email role");
  if (!task) throw new AppError(404, "Task not found.");
  res.json({ data: serializeDoc(task) });
});

export const createTask = asyncHandler(async (req, res) => {
  const created = await Task.create({
    title: req.body.title,
    description: req.body.description || "",
    status: req.body.status || "Pending",
    priority: req.body.priority || "Medium",
    dueDate: req.body.dueDate ? new Date(req.body.dueDate) : new Date(Date.now() + 7 * 86400000),
    assignee: cleanOptionalObjectId(req.body.assignee) || req.user._id,
    createdBy: req.user._id,
  });

  const task = await Task.findById(created._id)
    .populate("assignee", "name email role avatarUrl department")
    .populate("createdBy", "name email role");
  const payload = serializeDoc(task);

  emitEvent("task:created", payload);
  await logActivity({
    actor: req.user,
    action: "task:assigned",
    entityType: "Task",
    entityId: task._id,
    description: `Created task "${task.title}" (${task.priority} priority)${task.assignee?.name ? ` for ${task.assignee.name}` : ""}`,
  });
  await createNotification({
    recipient: task.assignee?._id || null,
    title: "New Task Assigned",
    message: `${req.user.name} assigned "${task.title}" (${task.priority} priority).`,
    type: "task",
    entityType: "Task",
    entityId: String(task._id),
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const updateTask = asyncHandler(async (req, res) => {
  const existing = await Task.findById(req.params.id);
  if (!existing) throw new AppError(404, "Task not found.");

  // RBAC: Employees can update/move their assigned tasks or tasks they created
  const userId = String(req.user._id);
  const isOwnerOrAssignee =
    String(existing.assignee || "") === userId || String(existing.createdBy || "") === userId;
  if (req.user.role === "Employee" && !isOwnerOrAssignee) {
    throw new AppError(403, "Employees can only update tasks assigned to or created by them.");
  }

  const updates = { ...req.body };
  if ("assignee" in updates) updates.assignee = cleanOptionalObjectId(updates.assignee);
  if ("dueDate" in updates && updates.dueDate) updates.dueDate = new Date(updates.dueDate);

  const task = await Task.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
    .populate("assignee", "name email role avatarUrl department")
    .populate("createdBy", "name email role");
  const payload = serializeDoc(task);

  const moved = existing.status !== task.status;
  emitEvent("task:updated", payload);
  await logActivity({
    actor: req.user,
    action: moved ? "task:moved" : "task:updated",
    entityType: "Task",
    entityId: task._id,
    description: moved
      ? `Moved task "${task.title}" from ${existing.status} to ${task.status}`
      : `Updated task "${task.title}"`,
  });
  if (moved) {
    await createNotification({
      recipient: task.assignee?._id || null,
      title: "Task Status Updated",
      message: `"${task.title}" moved to ${task.status} by ${req.user.name}.`,
      type: "task",
      entityType: "Task",
      entityId: String(task._id),
    });
  }
  await broadcastDashboardUpdate();

  res.json({ data: payload });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new AppError(404, "Task not found.");

  const id = String(task._id);
  emitEvent("task:deleted", { id, _id: id });
  await logActivity({
    actor: req.user,
    action: "task:deleted",
    entityType: "Task",
    entityId: id,
    description: `Deleted task "${task.title}"`,
  });
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: { id, deleted: true } });
});
