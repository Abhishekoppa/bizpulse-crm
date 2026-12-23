import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";
import { GSTIN_REGEX } from "../utils/formatters.js";

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => !v || GSTIN_REGEX.test(v),
        message: "Invalid GSTIN format (expected 15-character Indian GSTIN).",
      },
    },
    industry: { type: String, default: "IT & Software", trim: true },
    companySize: { type: String, default: "51-200", trim: true },
    businessType: { type: String, enum: ["B2B", "B2C", "B2G", "Enterprise", "SMB"], default: "B2B" },
    city: { type: String, default: "Mumbai", trim: true },
    state: { type: String, default: "Maharashtra", trim: true },
    country: { type: String, default: "India", trim: true },
    website: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    totalRevenue: { type: Number, default: 0, min: 0 },
    salesOwner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(companySchema);

export const Company = mongoose.model("Company", companySchema);
