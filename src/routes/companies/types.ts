export interface UserRef {
  _id: string;
  id?: string;
  name: string;
  email?: string;
  role?: "Admin" | "Manager" | "Employee";
  jobTitle?: string;
  avatarUrl?: string;
  city?: string;
  state?: string;
  region?: string;
}

export interface CompanyRecord {
  _id: string;
  id?: string;
  name: string;
  gstin?: string;
  industry?: string;
  companySize?: string;
  businessType?: string;
  city?: string;
  state?: string;
  country?: string;
  website?: string;
  phone?: string;
  totalRevenue?: number;
  salesOwner?: UserRef | string | null;
  avatarUrl?: string;
  isDemoData?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const INDUSTRY_OPTIONS = [
  "FinTech",
  "SaaS & IT Services",
  "E-Commerce & D2C",
  "Manufacturing",
  "Healthcare & Pharma",
  "Logistics & Supply Chain",
  "EdTech",
  "Renewable Energy",
  "FMCG & Retail",
  "Infrastructure & Real Estate",
  "Automotive",
  "Telecommunications",
  "AgriTech",
  "Financial Services",
];

export const COMPANY_SIZE_OPTIONS = [
  { label: "Startup (1-25)", value: "1-25" },
  { label: "Small (26-100)", value: "26-100" },
  { label: "Mid-Market (101-500)", value: "101-500" },
  { label: "Enterprise (501-2000)", value: "501-2000" },
  { label: "Large Enterprise (2000+)", value: "2000+" },
];

export const BUSINESS_TYPE_OPTIONS = [
  { label: "B2B", value: "B2B" },
  { label: "B2C", value: "B2C" },
  { label: "B2B2C", value: "B2B2C" },
  { label: "Enterprise SaaS", value: "Enterprise SaaS" },
  { label: "D2C", value: "D2C" },
  { label: "Government / PSU", value: "PSU" },
];

export function getRecordId(record?: { _id?: string; id?: string } | null): string {
  return record?._id || record?.id || "";
}

export function getRefName(ref?: UserRef | { _id?: string; name?: string } | string | null): string {
  if (!ref) return "";
  if (typeof ref === "string") return "";
  return ref.name || "";
}

export function getRefId(ref?: { _id?: string; id?: string } | string | null): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === "string") return ref;
  return ref._id || ref.id;
}

export function normalizeIndianPhoneRule() {
  return {
    validator: async (_: unknown, value?: string) => {
      if (!value || !value.trim()) return;
      const digits = value.replace(/\D/g, "");
      if (digits.length === 10 || (digits.length === 12 && digits.startsWith("91"))) {
        return;
      }
      throw new Error("Enter a valid Indian phone number (+91 XXXXX XXXXX)");
    },
  };
}

export function gstinValidationRule(validateGSTIN: (value: string) => boolean) {
  return {
    validator: async (_: unknown, value?: string) => {
      if (!value || !value.trim()) return;
      if (!validateGSTIN(value.trim().toUpperCase())) {
        throw new Error("Invalid GSTIN format (e.g., 27AABCU9603R1ZM)");
      }
    },
  };
}
