import type { BizPulseUser } from "./types";

export const TOKEN_STORAGE_KEY = "bizpulse_token";
export const USER_STORAGE_KEY = "bizpulse_user";

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function normalizeUser(raw: Partial<BizPulseUser> & { _id?: string; id?: string }): BizPulseUser {
  const id = String(raw.id || raw._id || "");
  return {
    id,
    _id: id,
    name: raw.name || "",
    email: raw.email || "",
    role: (raw.role as BizPulseUser["role"]) || "Employee",
    jobTitle: raw.jobTitle,
    department: raw.department,
    phone: raw.phone,
    city: raw.city,
    state: raw.state,
    region: raw.region,
    avatarUrl: raw.avatarUrl,
    isOnline: raw.isOnline,
    lastSeen: raw.lastSeen,
  };
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser(): BizPulseUser | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed ? normalizeUser(parsed) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: BizPulseUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalizeUser(user)));
    } else {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAuth(): void {
  setStoredToken(null);
  setStoredUser(null);
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined | null>): string {
  const normalizedPath =
    path.startsWith("http://") || path.startsWith("https://")
      ? path
      : `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  if (!params) return normalizedPath;

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  if (!qs) return normalizedPath;
  return `${normalizedPath}${normalizedPath.includes("?") ? "&" : "?"}${qs}`;
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { body, params, skipAuthRedirect = false, headers: initHeaders, ...rest } = options;

  const token = getStoredToken();
  const headers = new Headers(initHeaders);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData || typeof body === "string" || body instanceof Blob) {
      serializedBody = body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      serializedBody = JSON.stringify(body);
    }
  }

  const url = buildUrl(path, params);
  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers,
      body: serializedBody,
    });
  } catch (err) {
    throw new ApiError(
      err instanceof Error ? err.message : "Network error — please check backend connection.",
      0,
    );
  }

  const contentType = response.headers.get("content-type") || "";
  let data: unknown = null;
  if (response.status !== 204) {
    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      try {
        const text = await response.text();
        data = text ? { message: text } : null;
      } catch {
        data = null;
      }
    }
  }

  if (!response.ok) {
    const errObj = data as { message?: string; error?: string; errors?: Array<{ message?: string }> } | null;
    const msg =
      errObj?.message ||
      errObj?.error ||
      errObj?.errors?.[0]?.message ||
      `Request failed with status ${response.status}`;

    const isAuthEndpoint =
      path.includes("/api/auth/login") || path.includes("/api/auth/register");

    if (response.status === 401 && !skipAuthRedirect && !isAuthEndpoint) {
      clearStoredAuth();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    throw new ApiError(msg, response.status, data);
  }

  return data as T;
}

export function apiGet<T = unknown>(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
  options?: Omit<ApiFetchOptions, "method" | "params">,
): Promise<T> {
  return apiFetch<T>(path, { ...options, method: "GET", params });
}

export function apiPost<T = unknown>(
  path: string,
  body?: unknown,
  options?: Omit<ApiFetchOptions, "method" | "body">,
): Promise<T> {
  return apiFetch<T>(path, { ...options, method: "POST", body });
}

export function apiPut<T = unknown>(
  path: string,
  body?: unknown,
  options?: Omit<ApiFetchOptions, "method" | "body">,
): Promise<T> {
  return apiFetch<T>(path, { ...options, method: "PUT", body });
}

export function apiPatch<T = unknown>(
  path: string,
  body?: unknown,
  options?: Omit<ApiFetchOptions, "method" | "body">,
): Promise<T> {
  return apiFetch<T>(path, { ...options, method: "PATCH", body });
}

export function apiDelete<T = unknown>(
  path: string,
  options?: Omit<ApiFetchOptions, "method">,
): Promise<T> {
  return apiFetch<T>(path, { ...options, method: "DELETE" });
}
