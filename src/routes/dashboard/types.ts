import {
  formatDateTimeDDMMYYYY,
  formatINRCompact,
} from "@/utilities";

export { formatDateTimeDDMMYYYY, formatINRCompact };

export interface MonthlySalesPoint {
  month: number;
  year: number;
  label: string;
  revenue: number;
  dealsCount: number;
}

export interface DashboardMetrics {
  totalRevenue: number;
  activeLeads: number;
  totalCustomers: number;
  dealsClosed: number;
  pendingTasks: number;
  monthlySales: MonthlySalesPoint[];
}

export interface EventItem {
  _id?: string;
  id?: string;
  title: string;
  color?: string;
  startDate: string;
  endDate: string;
  description?: string;
  createdAt?: string;
}

export interface ActivityUser {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
  role?: string;
}

export interface ActivityItem {
  _id?: string;
  id?: string;
  type?: string;
  action?: string;
  entity?: string;
  entityType?: string;
  targetEntity?: string;
  entityId?: string;
  description?: string;
  message?: string;
  title?: string;
  metadata?: Record<string, unknown>;
  user?: ActivityUser | string | null;
  actorName?: string;
  createdAt: string;
}

export const getRecordId = (item?: { _id?: string; id?: string } | null): string => {
  if (!item) return "";
  return String(item._id ?? item.id ?? "");
};

export const unwrapArrayResponse = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "data" in payload) {
    const inner = (payload as { data: unknown }).data;
    if (Array.isArray(inner)) return inner as T[];
  }
  return [];
};

export const unwrapObjectResponse = <T,>(payload: unknown): T | null => {
  if (!payload || typeof payload !== "object") return null;
  if ("data" in payload) {
    const inner = (payload as { data: unknown }).data;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      return inner as T;
    }
  }
  return payload as T;
};

export const formatNumberIN = (value: number): string => {
  return (Number(value) || 0).toLocaleString("en-IN");
};

export const isDashboardMetricsPayload = (val: unknown): val is DashboardMetrics => {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.totalRevenue === "number" &&
    typeof obj.activeLeads === "number" &&
    typeof obj.totalCustomers === "number" &&
    typeof obj.dealsClosed === "number" &&
    typeof obj.pendingTasks === "number" &&
    Array.isArray(obj.monthlySales)
  );
};
