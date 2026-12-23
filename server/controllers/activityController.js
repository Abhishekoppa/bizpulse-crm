import { Activity } from "../models/Activity.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeDoc } from "../utils/serialize.js";

export const listActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const filter = {};
  if (req.query.entityType) {
    filter.entityType = String(req.query.entityType);
  }
  if (req.query.actor) {
    filter.actor = String(req.query.actor);
  }

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "name email role avatarUrl"),
    Activity.countDocuments(filter),
  ]);

  res.json({
    data: items.map(serializeDoc),
    total,
  });
});
