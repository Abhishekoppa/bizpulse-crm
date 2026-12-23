import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";

const activitySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorName: { type: String, default: "System", trim: true },
    action: { type: String, required: true, trim: true },
    entityType: {
      type: String,
      enum: ["Company", "Customer", "Lead", "Sale", "Task", "Event", "Employee", "Notification", "System"],
      default: "System",
      index: true,
    },
    entityId: { type: String, default: "" },
    description: { type: String, required: true, trim: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });
applySchemaTransforms(activitySchema);

export const Activity = mongoose.model("Activity", activitySchema);
