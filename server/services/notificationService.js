import { Notification } from "../models/Notification.js";
import { serializeDoc } from "../utils/serialize.js";
import { emitEvent, emitToUser } from "../socket/index.js";

export async function createNotification({
  recipient = null,
  title,
  message,
  type = "info",
  entityType = "",
  entityId = "",
  isDemoData = false,
}) {
  const recipientId = recipient?._id || recipient || null;
  const doc = await Notification.create({
    recipient: recipientId,
    title,
    message,
    type,
    isRead: false,
    readBy: [],
    entityType,
    entityId: entityId ? String(entityId) : "",
    isDemoData,
  });

  const payload = serializeDoc(doc);
  if (recipientId) {
    emitToUser(recipientId, "notification:new", payload);
  } else {
    emitEvent("notification:new", payload);
  }
  return payload;
}
