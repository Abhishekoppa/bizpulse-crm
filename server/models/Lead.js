import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";
import { REGIONS } from "./User.js";

export const LEAD_STAGES = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];

const leadSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    contactName: { type: String, required: true, trim: true },
    companyName: { type: String, default: "", trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    value: { type: Number, default: 0, min: 0 },
    stage: { type: String, enum: LEAD_STAGES, default: "New", index: true },
    source: { type: String, default: "Website Inquiry", trim: true },
    city: { type: String, default: "Mumbai", trim: true },
    state: { type: String, default: "Maharashtra", trim: true },
    region: { type: String, enum: REGIONS, default: "West", index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    notes: { type: String, default: "", trim: true },
    convertedCustomer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
    convertedSale: { type: mongoose.Schema.Types.ObjectId, ref: "Sale", default: null },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(leadSchema);

export const Lead = mongoose.model("Lead", leadSchema);
