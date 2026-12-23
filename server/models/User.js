import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";

export const ROLES = ["Admin", "Manager", "Employee"];
export const REGIONS = ["North", "South", "East", "West", "Central"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "Employee", index: true },
    jobTitle: { type: String, default: "Sales Executive", trim: true },
    department: { type: String, default: "Sales", trim: true },
    phone: { type: String, default: "+91 98200 00000", trim: true },
    city: { type: String, default: "Mumbai", trim: true },
    state: { type: String, default: "Maharashtra", trim: true },
    region: { type: String, enum: REGIONS, default: "West" },
    avatarUrl: { type: String, default: "" },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(userSchema);

export const User = mongoose.model("User", userSchema);
