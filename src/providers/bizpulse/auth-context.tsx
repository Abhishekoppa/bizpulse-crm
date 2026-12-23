import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  apiGet,
  apiPost,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  normalizeUser,
  setStoredToken,
  setStoredUser,
  setUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from "./api";
import type {
  AuthResponse,
  BizPulseUser,
  RegisterPayload,
  UserRole,
} from "./types";

interface AuthContextValue {
  user: BizPulseUser | null;
  role: UserRole | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isManagerOrAdmin: boolean;
  login: (email: string, password: string) => Promise<BizPulseUser>;
  register: (payload: RegisterPayload) => Promise<BizPulseUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<BizPulseUser | null>;
  updateUser: (updated: Partial<BizPulseUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<BizPulseUser | null>(() => getStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  );

  const clearAuthState = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthState();
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearAuthState]);

  const refreshMe = useCallback(async (): Promise<BizPulseUser | null> => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      clearAuthState();
      return null;
    }

    try {
      const res = await apiGet<{ user?: BizPulseUser; data?: BizPulseUser }>(
        "/api/auth/me",
      );
      const rawUser = res.user || res.data;
      if (!rawUser) {
        clearAuthState();
        return null;
      }
      const normalized = normalizeUser(rawUser);
      setStoredUser(normalized);
      setUser(normalized);
      setToken(activeToken);
      return normalized;
    } catch {
      clearAuthState();
      return null;
    }
  }, [clearAuthState]);

  useEffect(() => {
    let active = true;
    const initialToken = getStoredToken();
    if (!initialToken) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    refreshMe().finally(() => {
      if (active) {
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [refreshMe]);

  // Keep auth state synchronized across browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === TOKEN_STORAGE_KEY) {
        const nextToken = event.newValue;
        setToken(nextToken);
        if (!nextToken) {
          setUser(null);
        } else {
          const nextUser = getStoredUser();
          if (nextUser) setUser(nextUser);
        }
      }
      if (event.key === USER_STORAGE_KEY) {
        setUser(getStoredUser());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<BizPulseUser> => {
      const res = await apiPost<AuthResponse>(
        "/api/auth/login",
        { email: email.trim().toLowerCase(), password },
        { skipAuthRedirect: true },
      );
      const normalized = normalizeUser(res.user);
      setStoredToken(res.token);
      setStoredUser(normalized);
      setToken(res.token);
      setUser(normalized);
      return normalized;
    },
    [],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<BizPulseUser> => {
      const res = await apiPost<AuthResponse>(
        "/api/auth/register",
        {
          ...payload,
          email: payload.email.trim().toLowerCase(),
        },
        { skipAuthRedirect: true },
      );
      const normalized = normalizeUser(res.user);
      setStoredToken(res.token);
      setStoredUser(normalized);
      setToken(res.token);
      setUser(normalized);
      return normalized;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiPost("/api/auth/logout", {}, { skipAuthRedirect: true });
      }
    } catch {
      // Ignore network/401 errors during logout
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  const updateUser = useCallback((updated: Partial<BizPulseUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = normalizeUser({ ...prev, ...updated });
      setStoredUser(merged);
      return merged;
    });
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const role = user?.role ?? null;
    const isAuthenticated = Boolean(token && user);
    return {
      user,
      role,
      token,
      isAuthenticated,
      isLoading,
      isAdmin: role === "Admin",
      isManager: role === "Manager",
      isManagerOrAdmin: role === "Admin" || role === "Manager",
      login,
      register,
      logout,
      refreshMe,
      updateUser,
    };
  }, [
    user,
    token,
    isLoading,
    login,
    register,
    logout,
    refreshMe,
    updateUser,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
