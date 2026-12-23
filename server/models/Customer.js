import mongoose from "mongoose";
import { applySchemaTransforms } from "../utils/serialize.js";
import { GSTIN_REGEX } from "../utils/formatters.js";

export const CUSTOMER_STATUSES = ["Active", "Prospect", "Onboarding", "Inactive"];

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null },
    companyName: { type: String, default: "", trim: true },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => !v || GSTIN_REGEX.test(v),
        message: "Invalid GSTIN format (expected 15-character Indian GSTIN).",
      },
    },
    city: { type: String, default: "Bengaluru", trim: true },
    state: { type: String, default: "Karnataka", trim: true },
    country: { type: String, default: "India", trim: true },
    status: { type: String, enum: CUSTOMER_STATUSES, default: "Active", index: true },
    jobTitle: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    isDemoData: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

applySchemaTransforms(customerSchema);

export const Customer = mongoose.model("Customer", customerSchema);
