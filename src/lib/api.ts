import axios from "axios";
import { apiBase } from "./tenant";
import { useAuth, isAuthHydrated } from "./auth";
import { usePermissions } from "./permissions";
import { reportError } from "./observability";

export const api = axios.create();

const AUTH_PATHS = [
  "/auth/login/",
  "/auth/resolve/",
  "/auth/handoff/",
  "/auth/refresh/",
  "/auth/register/",
  "/auth/otp/",
  "/auth/onboarding/",
  "/auth/invite/",
  "/auth/password-reset/",
];

function isAuthRequest(url?: string) {
  return AUTH_PATHS.some((p) => url?.includes(p));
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
  // Validate before attaching credentials, including explicit onboarding tokens.
  const url = config.url || "";
  if (/[\\\u0000-\u0020\u007f]/.test(url)) throw new Error("Invalid API URL");
  const target = new URL(url, config.baseURL);
  if (target.origin !== new URL(config.baseURL).origin || target.username || target.password || target.pathname.startsWith("//")) {
    throw new Error("External API URLs are not allowed");
  }
  config.url = `${target.pathname}${target.search}`;
  // Public auth calls must not receive a leftover workspace token. Onboarding
  // calls provide their short-lived onboarding token explicitly.
  if (!isAuthRequest(config.url) && !(config as any)._onboarding) {
    const token = useAuth.getState().access;
    if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const status = error.response?.status;
    if (status === 402 && error.response?.data?.code === "subscription_limited" && typeof window !== "undefined") {
      window.dispatchEvent(new Event("shehena:subscription-limited"));
    }

    if (status === 401 && typeof window !== "undefined" && original && !original._retry && !isAuthRequest(original.url) && !(original as any)._onboarding) {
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

    if (status === 401 && typeof window !== "undefined" && (isAuthRequest(original?.url) || (original as any)?._onboarding)) {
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
    if (!status || status >= 500) {
      reportError(error, {
        area: "api",
        status,
        method: original?.method?.toUpperCase(),
        path: original?.url?.split("?")[0],
        requestId: error.response?.headers?.["x-request-id"],
      });
    }
    return Promise.reject(error);
  }
);
