import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";
import { REGIONS } from "./User.js";

export const SALE_STATUSES = ["Open", "Won", "Lost"];

const saleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null },
    companyName: { type: String, default: "", trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
    status: { type: String, enum: SALE_STATUSES, default: "Open", index: true },
    closeDate: { type: Date, default: Date.now, index: true },
    region: { type: String, enum: REGIONS, default: "West", index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    notes: { type: String, default: "", trim: true },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(saleSchema);

export const Sale = mongoose.model("Sale", saleSchema);
