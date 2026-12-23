import { authProvider as realAuthProvider } from "./auth";
import {
  dataProvider as realDataProvider,
  liveProvider as realLiveProvider,
} from "./data";
import { mockAuthProvider, mockDataProvider, mockLiveProvider } from "./mock";

const useMock = import.meta.env.VITE_USE_MOCK_API === "true";

// Legacy providers retained untouched for reference/compatibility
export const authProvider = useMock ? mockAuthProvider : realAuthProvider;
export const dataProvider = useMock ? mockDataProvider : realDataProvider;
export const liveProvider = useMock ? mockLiveProvider : realLiveProvider;
export { authCredentials } from "./auth";
export { API_BASE_URL, API_URL, client, WS_URL, wsClient } from "./data";

// BizPulse real-time REST + JWT + Socket.IO platform exports
export * from "./bizpulse";
