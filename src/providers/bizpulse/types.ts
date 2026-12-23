export type UserRole = "Admin" | "Manager" | "Employee";

export interface BizPulseUser {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  jobTitle?: string;
  department?: string;
  phone?: string;
  city?: string;
  state?: string;
  region?: "North" | "South" | "East" | "West" | "Central" | string;
  avatarUrl?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface AuthResponse {
  token: string;
  user: BizPulseUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  jobTitle?: string;
  phone?: string;
  city?: string;
  state?: string;
  region?: string;
}

export interface NotificationItem {
  _id: string;
  id?: string;
  title?: string;
  message: string;
  type?:
    | "lead"
    | "customer"
    | "deal"
    | "sale"
    | "task"
    | "company"
    | "system"
    | "info"
    | "success"
    | "warning"
    | string;
  entityType?: string;
  entityId?: string;
  isRead?: boolean;
  read?: boolean;
  createdAt: string;
  actorName?: string;
  isDemoData?: boolean;
}

export interface NotificationsResponse {
  data: NotificationItem[];
  total: number;
  unreadCount: number;
}

export interface ApiListResponse<T> {
  data: T[];
  total: number;
  unreadCount?: number;
}

export interface ApiItemResponse<T> {
  data: T;
}

export type BizPulseSocketEvent =
  | "dashboard:updated"
  | "activity:created"
  | "notification:new"
  | "task:created"
  | "task:updated"
  | "task:deleted"
  | "lead:created"
  | "lead:updated"
  | "lead:deleted"
  | "customer:created"
  | "customer:updated"
  | "customer:deleted"
  | "company:created"
  | "company:updated"
  | "company:deleted"
  | "sale:created"
  | "sale:updated"
  | "sale:deleted"
  | "employee:presence"
  | "demo:reset";

export type SocketConnectionStatus =
  | "connected"
  | "connecting"
  | "reconnecting"
  | "disconnected";

export interface PresencePayload {
  userId: string;
  isOnline: boolean;
  lastSeen?: string;
}
