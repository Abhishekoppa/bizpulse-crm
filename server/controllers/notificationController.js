import { Notification } from "../models/Notification.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeDoc } from "../utils/serialize.js";

function isReadByUser(doc, userId) {
  if (doc.recipient) {
    return Boolean(doc.isRead);
  }
  if (doc.isRead) return true;
  return Array.isArray(doc.readBy) && doc.readBy.some((id) => String(id) === String(userId));
}

export const listNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
  const userId = req.user._id;
  const filter = { $or: [{ recipient: userId }, { recipient: null }] };

  const items = await Notification.find(filter).sort({ createdAt: -1 }).limit(limit);
  const data = items.map((doc) => {
    const s = serializeDoc(doc);
    return {
      ...s,
      isRead: isReadByUser(doc, userId),
    };
  });

  const unreadCount = data.filter((n) => !n.isRead).length;
  const total = await Notification.countDocuments(filter);

  res.json({ data, total, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) throw new AppError(404, "Notification not found.");

  const userId = req.user._id;
  if (notification.recipient && String(notification.recipient) !== String(userId)) {
    throw new AppError(403, "Cannot modify another user's notification.");
  }

  if (notification.recipient) {
    notification.isRead = true;
  } else {
    const already = notification.readBy.some((id) => String(id) === String(userId));
    if (!already) notification.readBy.push(userId);
  }
  await notification.save();

  res.json({
    data: {
      ...serializeDoc(notification),
      isRead: true,
    },
  });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  await Promise.all([
    Notification.updateMany({ recipient: userId, isRead: false }, { $set: { isRead: true } }),
    Notification.updateMany({ recipient: null }, { $addToSet: { readBy: userId } }),
  ]);

  res.json({ ok: true, unreadCount: 0 });
});
