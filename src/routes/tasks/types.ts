export type TaskStatus = "Pending" | "In Progress" | "Review" | "Completed";
export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export interface EmployeeRef {
  _id?: string;
  id?: string;
  name: string;
  email?: string;
  role?: string;
  jobTitle?: string;
  avatarUrl?: string;
}

export interface TaskItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  assignee?: EmployeeRef | string | null;
  createdBy?: EmployeeRef | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const TASK_COLUMNS: {
  id: TaskStatus;
  title: TaskStatus;
  dotColor: string;
  softBg: string;
}[] = [
  { id: "Pending", title: "Pending", dotColor: "#D97706", softBg: "#FFFBEB" },
  {
    id: "In Progress",
    title: "In Progress",
    dotColor: "#64748B",
    softBg: "#F1F5F9",
  },
  { id: "Review", title: "Review", dotColor: "#1D4ED8", softBg: "#EFF6FF" },
  {
    id: "Completed",
    title: "Completed",
    dotColor: "#059669",
    softBg: "#ECFDF5",
  },
];

export const PRIORITY_OPTIONS: TaskPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

export const PRIORITY_CONFIG: Record<
  TaskPriority,
  { color: string; bg: string; border: string }
> = {
  Low: { color: "#475467", bg: "#F2F4F7", border: "#EAECF0" },
  Medium: { color: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  High: { color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  Urgent: { color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
};

const VALID_STATUSES = new Set<TaskStatus>([
  "Pending",
  "In Progress",
  "Review",
  "Completed",
]);

const VALID_PRIORITIES = new Set<TaskPriority>([
  "Low",
  "Medium",
  "High",
  "Urgent",
]);

export const getTaskId = (task?: { _id?: string; id?: string } | null): string => {
  if (!task) return "";
  return String(task._id ?? task.id ?? "");
};

export const getEmployeeId = (
  emp?: EmployeeRef | string | null,
): string => {
  if (!emp) return "";
  if (typeof emp === "string") return emp;
  return String(emp._id ?? emp.id ?? "");
};

export const normalizeStatus = (raw?: string | null): TaskStatus => {
  if (raw && VALID_STATUSES.has(raw as TaskStatus)) {
    return raw as TaskStatus;
  }
  const lowered = (raw ?? "").trim().toLowerCase();
  if (lowered === "in progress" || lowered === "in_progress") return "In Progress";
  if (lowered === "review" || lowered === "in review") return "Review";
  if (lowered === "completed" || lowered === "done") return "Completed";
  return "Pending";
};

export const normalizePriority = (raw?: string | null): TaskPriority => {
  if (raw && VALID_PRIORITIES.has(raw as TaskPriority)) {
    return raw as TaskPriority;
  }
  const lowered = (raw ?? "").trim().toLowerCase();
  if (lowered === "urgent") return "Urgent";
  if (lowered === "high") return "High";
  if (lowered === "low") return "Low";
  return "Medium";
};

export const normalizeTask = (raw: Record<string, unknown>): TaskItem => {
  const id = String(raw._id ?? raw.id ?? "");
  return {
    _id: raw._id ? String(raw._id) : id,
    id,
    title: String(raw.title ?? "Untitled Task"),
    description: typeof raw.description === "string" ? raw.description : "",
    status: normalizeStatus(typeof raw.status === "string" ? raw.status : undefined),
    priority: normalizePriority(
      typeof raw.priority === "string" ? raw.priority : undefined,
    ),
    dueDate:
      typeof raw.dueDate === "string" && raw.dueDate.length > 0
        ? raw.dueDate
        : null,
    assignee: (raw.assignee as EmployeeRef | string | null | undefined) ?? null,
    createdBy: (raw.createdBy as EmployeeRef | string | null | undefined) ?? null,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
  };
};

export const unwrapArray = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "data" in payload) {
    const inner = (payload as { data: unknown }).data;
    if (Array.isArray(inner)) return inner as T[];
  }
  return [];
};

export const unwrapObject = (payload: unknown): Record<string, unknown> | null => {
  if (!payload || typeof payload !== "object") return null;
  if ("data" in payload) {
    const inner = (payload as { data: unknown }).data;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      return inner as Record<string, unknown>;
    }
  }
  return payload as Record<string, unknown>;
};

export const resolveAssignee = (
  assignee: TaskItem["assignee"],
  employees: EmployeeRef[],
): EmployeeRef | null => {
  if (!assignee) return null;
  if (typeof assignee === "object" && assignee.name) {
    return assignee;
  }
  const id = typeof assignee === "string" ? assignee : getEmployeeId(assignee);
  if (!id) return null;
  return employees.find((emp) => getEmployeeId(emp) === id) ?? null;
};
