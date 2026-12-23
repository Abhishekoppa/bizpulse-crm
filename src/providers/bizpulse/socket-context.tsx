import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { io, type Socket } from "socket.io-client";

import { useAuth } from "./auth-context";
import type { BizPulseSocketEvent, SocketConnectionStatus } from "./types";

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  status: SocketConnectionStatus;
  lastEventAt: number | null;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
  status: "disconnected",
  lastEventAt: null,
});

const SOCKET_URL =
  (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || "")
    .replace(/\/+$/, "") ||
  (typeof window !== "undefined" ? window.location.origin : "");

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<SocketConnectionStatus>("disconnected");
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);

  useEffect(() => {
    if (!token || !isAuthenticated) {
      setSocket((prev) => {
        if (prev) {
          prev.removeAllListeners();
          prev.disconnect();
        }
        return null;
      });
      setStatus("disconnected");
      return;
    }

    setStatus("connecting");
    const instance = io(SOCKET_URL, {
      path: "/socket.io",
      auth: { token },
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      timeout: 10000,
    });

    const handleConnect = () => {
      setStatus("connected");
    };

    const handleDisconnect = () => {
      setStatus("disconnected");
    };

    const handleConnectError = () => {
      setStatus("reconnecting");
    };

    const handleReconnectAttempt = () => {
      setStatus("reconnecting");
    };

    const handleReconnect = () => {
      setStatus("connected");
    };

    const handleAnyEvent = () => {
      setLastEventAt(Date.now());
    };

    instance.on("connect", handleConnect);
    instance.on("disconnect", handleDisconnect);
    instance.on("connect_error", handleConnectError);
    instance.io.on("reconnect_attempt", handleReconnectAttempt);
    instance.io.on("reconnect", handleReconnect);
    instance.onAny(handleAnyEvent);

    setSocket(instance);

    return () => {
      instance.off("connect", handleConnect);
      instance.off("disconnect", handleDisconnect);
      instance.off("connect_error", handleConnectError);
      instance.io.off("reconnect_attempt", handleReconnectAttempt);
      instance.io.off("reconnect", handleReconnect);
      instance.offAny(handleAnyEvent);
      instance.disconnect();
      setSocket(null);
      setStatus("disconnected");
    };
  }, [token, isAuthenticated]);

  const value = useMemo<SocketContextValue>(
    () => ({
      socket,
      connected: status === "connected",
      status,
      lastEventAt,
    }),
    [socket, status, lastEventAt],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};

export function useSocket(): SocketContextValue {
  return useContext(SocketContext);
}

/**
 * Subscribe cleanly to one or more BizPulse Socket.IO events.
 * Uses a ref for the handler so callers do not need to memoize callbacks.
 */
export function useSocketEvent<T = unknown>(
  event: BizPulseSocketEvent | BizPulseSocketEvent[] | string | string[],
  handler: (payload: T, eventName: string) => void,
): void {
  const { socket } = useSocket();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const eventKey = Array.isArray(event) ? event.join("|") : event;

  useEffect(() => {
    if (!socket || !eventKey) return;
    const events = eventKey.split("|").filter(Boolean);

    const listeners = events.map((evtName) => {
      const listener = (payload: T) => {
        handlerRef.current(payload, evtName);
      };
      socket.on(evtName, listener);
      return { evtName, listener };
    });

    return () => {
      listeners.forEach(({ evtName, listener }) => {
        socket.off(evtName, listener);
      });
    };
  }, [socket, eventKey]);
}
