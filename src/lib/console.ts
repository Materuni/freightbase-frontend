"use client";
/* Platform console session and API client. Kept apart from the workspace
   session (lib/auth.ts, lib/api.ts): its own stored session, its own sign-in,
   and every call goes to the platform API's /api/v1/console/. */
import axios from "axios";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiBase } from "./tenant";

export type ConsoleRole = "founder" | "finance" | "sales" | "support";
export interface ConsoleUser {
  id: string;
  name: string;
  email: string;
  role: ConsoleRole;
  role_label: string;
  capabilities: string[];
}

interface ConsoleSession {
  access: string | null;
  refresh: string | null;
  user: ConsoleUser | null;
  set: (s: Partial<Pick<ConsoleSession, "access" | "refresh" | "user">>) => void;
  clear: () => void;
}

export const useConsole = create<ConsoleSession>()(
  persist(
    (set) => ({
      access: null, refresh: null, user: null,
      set: (s) => set(s),
      clear: () => set({ access: null, refresh: null, user: null }),
    }),
    { name: "shehena-console-session", version: 1 },
  ),
);

/** What the signed-in console user may do (mirrors the API's capability list). */
export function useCan(capability: string): boolean {
  return useConsole((s) => Boolean(s.user?.capabilities.includes(capability)));
}

export const consoleApi = axios.create();

consoleApi.interceptors.request.use((config) => {
  config.baseURL = `${apiBase()}/api/v1/console`;
  const token = useConsole.getState().access;
  if (token && !config.url?.startsWith("/login")) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccess(): Promise<string | null> {
  const refresh = useConsole.getState().refresh;
  if (!refresh) return null;
  try {
    const { data } = await axios.post(`${apiBase()}/api/v1/console/refresh/`, { refresh });
    useConsole.getState().set({ access: data.access, refresh: data.refresh ?? refresh });
    return data.access as string;
  } catch {
    return null;
  }
}

consoleApi.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status === 401 && original && !original._retry && !original.url?.startsWith("/login")) {
      original._retry = true;
      refreshing = refreshing ?? refreshAccess().finally(() => { refreshing = null; });
      const token = await refreshing;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return consoleApi(original);
      }
      useConsole.getState().clear();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") window.location.replace("/login");
    }
    return Promise.reject(error);
  },
);

export function apiError(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data as Record<string, unknown> | undefined;
  if (typeof data?.detail === "string") return data.detail;
  return fallback;
}

/* ── formatting ─────────────────────────────────────────────────────── */

export const money = (value: string | number | null | undefined, currency = "TZS") =>
  `${currency} ${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: currency === "USD" ? 2 : 0 })}`;

export const day = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** "3 days ago", "in 5 days", "today". */
export function relative(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === -1) return "Yesterday";
  if (days === 1) return "Tomorrow";
  return days < 0 ? `${-days} days ago` : `in ${days} days`;
}

/** Subscription / workspace state in one label and colour. */
export function workspaceState(w: { status: string; schema_status: string; subscription_status: string | null }):
  [string, string] {
  if (w.status === "suspended") return ["Suspended", "bg-red-50 text-red-700"];
  if (w.schema_status === "failed") return ["Setup failed", "bg-red-50 text-red-700"];
  if (w.schema_status === "pending") return ["Setting up", "bg-ink-100 text-ink-700"];
  switch (w.subscription_status) {
    case "active": return ["Paying", "bg-green-50 text-green-700"];
    case "trialing": return ["On trial", "bg-blue-50 text-blue-700"];
    case "limited": return ["Trial ended, unpaid", "bg-amber-50 text-amber-800"];
    case "past_due": return ["Past due", "bg-amber-50 text-amber-800"];
    case "cancelled": return ["Cancelled", "bg-ink-100 text-ink-600"];
    default: return ["No subscription", "bg-ink-100 text-ink-600"];
  }
}

export const ROLE_TONE: Record<string, string> = {
  founder: "bg-violet-50 text-violet-700",
  finance: "bg-green-50 text-green-700",
  sales: "bg-blue-50 text-blue-700",
  support: "bg-amber-50 text-amber-800",
};
