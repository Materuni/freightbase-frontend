import axios from "axios";
import { apiBase } from "./tenant";
import { useAuth, isAuthHydrated } from "./auth";
import { usePermissions } from "./permissions";
import { getOnboardingToken } from "./onboarding";

export const api = axios.create();

/** Flatten DRF/axios error payloads into a single user-facing string. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data !== "object" || data === null) return fallback;

  const obj = data as Record<string, unknown>;
  if (typeof obj.detail === "string") return obj.detail;
  if (Array.isArray(obj.detail)) return obj.detail.map(String).join(" ");

  const parts = Object.values(obj)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter(Boolean)
    .map(String);
  return parts.length ? parts.join(" ") : fallback;
}

const AUTH_PATHS = [
  "/auth/login/", "/auth/resolve/", "/auth/handoff/", "/auth/refresh/",
  "/auth/register/", "/auth/invite/", "/auth/check-subdomain/",
];
const ONBOARDING_PATHS = ["/auth/otp/", "/auth/onboarding/complete/"];

function isAuthRequest(url?: string) {
  return AUTH_PATHS.some((p) => url?.includes(p));
}

function isOnboardingRequest(url?: string) {
  return ONBOARDING_PATHS.some((p) => url?.includes(p));
}

let isRefreshing = false;
let refreshWaiters: Array<(token: string) => void> = [];

function onRefreshed(token: string) {
  refreshWaiters.forEach((cb) => cb(token));
  refreshWaiters = [];
}

function forceLogout() {
  // Persist rehydrates async — a 401 before that must not wipe a valid session.
  if (!isAuthHydrated()) return;
  useAuth.getState().logout();
  usePermissions.getState().clear();
  if (typeof window !== "undefined" && !location.pathname.startsWith("/login")) {
    location.href = "/login";
  }
}

api.interceptors.request.use((config) => {
  config.baseURL = apiBase();
  if (isOnboardingRequest(config.url)) {
    const token = getOnboardingToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } else if (!isAuthRequest(config.url)) {
    const token = useAuth.getState().access;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const status = error.response?.status;

    if (status === 401 && typeof window !== "undefined" && original && !original._retry && !isAuthRequest(original.url)) {
      const refresh = useAuth.getState().refresh;
      if (!refresh) {
        forceLogout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshWaiters.push((token) => {
            original.headers.Authorization = `Bearer ${token}`;
            resolve(api(original));
          });
          // If refresh ultimately fails, the waiter never fires — attach a
          // timeout guard via the shared refresh promise below.
          setTimeout(() => reject(error), 30_000);
        });
      }

      original._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(`${apiBase()}/api/v1/auth/refresh/`, { refresh });
        useAuth.getState().setSession({ access: data.access, refresh: data.refresh });
        onRefreshed(data.access);
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch {
        refreshWaiters = [];
        forceLogout();
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    if (status === 401 && typeof window !== "undefined" && isAuthRequest(original?.url)) {
      // Let login/handoff pages handle their own auth errors.
    } else if (status === 401 && typeof window !== "undefined" && original?._retry) {
      forceLogout();
    }

    if (status === 403) {
      // The role/archetype that made a button visible may have changed
      // server-side mid-session (an Owner demoted this user while their tab
      // was open) — refresh so nav/gated UI catches up on the next render
      // instead of just leaving a stale-but-visible action around.
      usePermissions.getState().refresh();
    }
    return Promise.reject(error);
  }
);
