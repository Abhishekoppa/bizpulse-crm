import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

export const SALES_REGIONS = [
  "North",
  "South",
  "East",
  "West",
  "Central",
] as const;

export type SalesRegion = (typeof SALES_REGIONS)[number];

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Chandigarh",
  "Jammu and Kashmir",
  "Ladakh",
  "Puducherry",
] as const;

export type IndianState = (typeof INDIAN_STATES)[number];

export const INDIAN_CITIES = [
  "Mumbai",
  "Bengaluru",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Pune",
  "Kolkata",
  "Ahmedabad",
  "Gurugram",
  "Noida",
  "Jaipur",
  "Kochi",
  "Chandigarh",
  "Indore",
  "Surat",
  "Coimbatore",
  "Nagpur",
  "Lucknow",
  "Visakhapatnam",
  "Bhubaneswar",
  "Vadodara",
  "Mysuru",
] as const;

export const INDIAN_INDUSTRIES = [
  "IT Services",
  "SaaS",
  "FinTech",
  "BFSI",
  "E-Commerce",
  "Manufacturing",
  "Healthcare",
  "Pharmaceuticals",
  "Logistics",
  "Retail",
  "Telecom",
  "Renewable Energy",
  "EdTech",
  "Real Estate",
  "Consulting",
] as const;

/**
 * Formats a number as Indian Rupees (₹) using the en-IN numbering system (lakhs/crores).
 * Example: formatINR(2485000) -> "₹24,85,000"
 */
export const formatINR = (
  value: number | string | null | undefined,
  options?: { decimals?: number; compact?: boolean },
): string => {
  const numeric = typeof value === "string" ? Number(value) : value ?? 0;
  if (!Number.isFinite(numeric)) {
    return "₹0";
  }

  if (options?.compact) {
    return formatINRCompact(numeric);
  }

  const decimals = options?.decimals ?? 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numeric);
};

/**
 * Formats a numeric INR value compactly using Indian units (Cr / L / K).
 * Example: 12500000 -> "₹1.25Cr", 245000 -> "₹2.45L", 45000 -> "₹45K"
 */
export const formatINRCompact = (
  value: number | string | null | undefined,
): string => {
  const numeric = typeof value === "string" ? Number(value) : value ?? 0;
  if (!Number.isFinite(numeric)) {
    return "₹0";
  }

  const sign = numeric < 0 ? "-" : "";
  const abs = Math.abs(numeric);

  const trim = (n: number, d = 2) =>
    n.toFixed(d).replace(/\.?0+$/, "");

  if (abs >= 1e7) {
    return `${sign}₹${trim(abs / 1e7)}Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${trim(abs / 1e5)}L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${trim(abs / 1e3, 1)}K`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
};

/**
 * Formats a date string/Date/timestamp as DD/MM/YYYY.
 */
export const formatDateDDMMYYYY = (
  value: string | number | Date | null | undefined,
): string => {
  if (!value) return "—";
  const parsed = dayjs(value);
  if (!parsed.isValid()) return "—";
  return parsed.format("DD/MM/YYYY");
};

/**
 * Formats a date string/Date/timestamp as DD/MM/YYYY HH:mm.
 */
export const formatDateTimeDDMMYYYY = (
  value: string | number | Date | null | undefined,
): string => {
  if (!value) return "—";
  const parsed = dayjs(value);
  if (!parsed.isValid()) return "—";
  return parsed.format("DD/MM/YYYY HH:mm");
};

/**
 * Formats recent timestamps cleanly (e.g. "2m ago") and older dates as DD/MM/YYYY HH:mm.
 */
export const formatRelativeTime = (
  value: string | number | Date | null | undefined,
): string => {
  if (!value) return "—";
  const parsed = dayjs(value);
  if (!parsed.isValid()) return "—";
  const diffSec = dayjs().diff(parsed, "second");
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 7) return parsed.fromNow();
  return parsed.format("DD/MM/YYYY HH:mm");
};

/**
 * Standard 15-character Indian GSTIN regex.
 */
export const GSTIN_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Validates an optional Indian GSTIN.
 * Empty/null/undefined values are considered valid because GSTIN is optional.
 */
export const validateGSTIN = (value?: string | null): boolean => {
  if (!value || !value.trim()) return true;
  return GSTIN_REGEX.test(value.trim().toUpperCase());
};

/**
 * Formats an Indian phone number cleanly as "+91 XXXXX XXXXX".
 */
export const formatPhoneIN = (value?: string | null): string => {
  if (!value) return "—";
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91 ${digits.slice(1, 6)} ${digits.slice(6)}`;
  }
  return trimmed;
};
