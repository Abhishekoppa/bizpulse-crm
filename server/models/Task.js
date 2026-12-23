import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";

export const TASK_STATUSES = ["Pending", "In Progress", "Review", "Completed"];
export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: "", trim: true },
    status: { type: String, enum: TASK_STATUSES, default: "Pending", index: true },
    priority: { type: String, enum: TASK_PRIORITIES, default: "Medium", index: true },
    dueDate: { type: Date, default: () => new Date(Date.now() + 7 * 86400000), index: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(taskSchema);

export const Task = mongoose.model("Task", taskSchema);
