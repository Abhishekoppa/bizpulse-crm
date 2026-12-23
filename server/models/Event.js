import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    color: { type: String, default: "#1D4ED8", trim: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(eventSchema);

export const Event = mongoose.model("Event", eventSchema);
