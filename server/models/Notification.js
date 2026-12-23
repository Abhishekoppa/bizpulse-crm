import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["info", "success", "warning", "error", "lead", "customer", "sale", "task", "system"],
      default: "info",
    },
    isRead: { type: Boolean, default: false, index: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    entityType: { type: String, default: "" },
    entityId: { type: String, default: "" },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });
applySchemaTransforms(notificationSchema);

export const Notification = mongoose.model("Notification", notificationSchema);
