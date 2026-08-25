"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { api } from "./api";
import { useAuth } from "./auth";

export type SchemaStatus = "pending" | "ready" | "failed";

export const SETUP_LOADER_LABEL = "Setting up your workspace…";
const WAITING_KEY = "shehena.waiting-schema";
const HANDOFF_KEY = "shehena.pending-handoff";

export type WorkspaceStatusPayload = {
  schema_status: SchemaStatus;
  subdomain: string;
  workspace_domain: string;
  company_name: string;
  company_size: string;
  needs_company_setup: boolean;
};

interface WorkspaceStatusState {
  /** Null until /me or workspace-status has answered. */
  schemaStatus: SchemaStatus | null;
  loaded: boolean;
  payload: WorkspaceStatusPayload | null;
  waitingForSchema: boolean;
  setSchemaStatus: (status: SchemaStatus | null) => void;
  setPayload: (payload: WorkspaceStatusPayload) => void;
  clear: () => void;
}

function isSchemaStatus(value: unknown): value is SchemaStatus {
  return value === "pending" || value === "ready" || value === "failed";
}

function readWaitingFlag() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(WAITING_KEY) === "1";
  } catch {
    return false;
  }
}

export function markWaitingForSchema() {
  if (typeof window !== "undefined") {
    try { sessionStorage.setItem(WAITING_KEY, "1"); } catch { /* ignore */ }
  }
  useWorkspaceStatus.setState({ waitingForSchema: true });
}

export function clearWaitingForSchema() {
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(WAITING_KEY);
      sessionStorage.removeItem(HANDOFF_KEY);
    } catch { /* ignore */ }
  }
  useWorkspaceStatus.setState({ waitingForSchema: false });
}

export type PendingHandoff = { subdomain: string; code: string; next: string };

export function stashPendingHandoff(handoff: PendingHandoff) {
  if (typeof window === "undefined") return;
  try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff)); } catch { /* ignore */ }
}

export function peekPendingHandoff(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(sessionStorage.getItem(HANDOFF_KEY));
  } catch {
    return false;
  }
}

export function takePendingHandoff(): PendingHandoff | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(HANDOFF_KEY);
    return JSON.parse(raw) as PendingHandoff;
  } catch {
    return null;
  }
}

export const useWorkspaceStatus = create<WorkspaceStatusState>((set) => ({
  schemaStatus: null,
  loaded: false,
  payload: null,
  waitingForSchema: false,
  setSchemaStatus: (schemaStatus) => set({ schemaStatus, loaded: schemaStatus != null }),
  setPayload: (payload) => set((state) => {
    const waitingForSchema =
      payload.schema_status === "pending"
        ? (state.waitingForSchema || readWaitingFlag())
        : peekPendingHandoff();
    if (payload.schema_status === "ready" || payload.schema_status === "failed") {
      if (!peekPendingHandoff() && typeof window !== "undefined") {
        try { sessionStorage.removeItem(WAITING_KEY); } catch { /* ignore */ }
      }
    }
    const prev = state.payload;
    if (
      prev &&
      prev.schema_status === payload.schema_status &&
      prev.subdomain === payload.subdomain &&
      prev.workspace_domain === payload.workspace_domain &&
      prev.company_name === payload.company_name &&
      prev.company_size === payload.company_size &&
      prev.needs_company_setup === payload.needs_company_setup &&
      state.waitingForSchema === waitingForSchema
    ) {
      return state;
    }
    return {
      payload,
      schemaStatus: payload.schema_status,
      loaded: true,
      waitingForSchema,
    };
  }),
  clear: () => set({ schemaStatus: null, loaded: false, payload: null }),
}));

/** Seed schema_status from GET /api/v1/auth/me/. */
export function ingestSchemaStatus(status: unknown) {
  if (isSchemaStatus(status)) {
    useWorkspaceStatus.getState().setSchemaStatus(status);
    if (status === "ready" || status === "failed") {
      if (!peekPendingHandoff()) clearWaitingForSchema();
    }
  }
}

/** True when a tenant API 503 is the provisioning gate, not a real outage. */
export function isWorkspaceNotReadyError(error: unknown): boolean {
  const data = (error as { response?: { data?: { code?: string } } })?.response?.data;
  return data?.code === "workspace_not_ready";
}

export function useWorkspaceReady() {
  return useWorkspaceStatus((s) => s.loaded && s.schemaStatus === "ready");
}

/** True from company save until schema_status is ready — including across subdomain handoff. */
export function useWaitingForSchema() {
  const waiting = useWorkspaceStatus((s) => s.waitingForSchema);
  const schemaStatus = useWorkspaceStatus((s) => s.schemaStatus);
  const needsSetup = useWorkspaceStatus((s) => s.payload?.needs_company_setup);
  const [stored] = useState(() => readWaitingFlag());

  useEffect(() => {
    if (stored) useWorkspaceStatus.setState({ waitingForSchema: true });
  }, [stored]);

  return waiting || stored || (schemaStatus === "pending" && needsSetup === false);
}

/** Poll GET /api/v1/auth/workspace-status/ while schema_status is pending. */
export function useWorkspaceStatusPoll() {
  const access = useAuth((s) => s.access);

  useEffect(() => {
    if (!access) {
      useWorkspaceStatus.getState().clear();
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      try {
        const { data } = await api.get<WorkspaceStatusPayload>("/api/v1/auth/workspace-status/");
        if (cancelled) return;
        useWorkspaceStatus.getState().setPayload(data);
        if (data.schema_status === "pending") {
          timer = setTimeout(tick, 2000);
        }
      } catch {
        if (!cancelled) timer = setTimeout(tick, 4000);
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [access]);
}
