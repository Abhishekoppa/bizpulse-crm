import { Activity } from "../models/Activity.js";
import { serializeDoc } from "../utils/serialize.js";
import { emitEvent } from "../socket/index.js";

export async function logActivity({
  actor = null,
  actorName = "System",
  action,
  entityType = "System",
  entityId = "",
  description,
  metadata = {},
  isDemoData = false,
}) {
  const doc = await Activity.create({
    actor: actor?._id || actor || null,
    actorName: actor?.name || actorName || "System",
    action,
    entityType,
    entityId: entityId ? String(entityId) : "",
    description,
    metadata,
    isDemoData,
  });

  const payload = serializeDoc(doc);
  emitEvent("activity:created", payload);
  return payload;
}
