"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { api } from "./api";
import { useAuth } from "./auth";

export type SchemaStatus = "pending" | "ready" | "failed";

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
  setSchemaStatus: (status: SchemaStatus | null) => void;
  setPayload: (payload: WorkspaceStatusPayload) => void;
  clear: () => void;
}

function isSchemaStatus(value: unknown): value is SchemaStatus {
  return value === "pending" || value === "ready" || value === "failed";
}

export const useWorkspaceStatus = create<WorkspaceStatusState>((set) => ({
  schemaStatus: null,
  loaded: false,
  payload: null,
  setSchemaStatus: (schemaStatus) => set({ schemaStatus, loaded: schemaStatus != null }),
  setPayload: (payload) => set((state) => {
    const prev = state.payload;
    if (
      prev &&
      prev.schema_status === payload.schema_status &&
      prev.subdomain === payload.subdomain &&
      prev.workspace_domain === payload.workspace_domain &&
      prev.company_name === payload.company_name &&
      prev.company_size === payload.company_size &&
      prev.needs_company_setup === payload.needs_company_setup
    ) {
      return state;
    }
    return { payload, schemaStatus: payload.schema_status, loaded: true };
  }),
  clear: () => set({ schemaStatus: null, loaded: false, payload: null }),
}));

/** Seed schema_status from GET /api/v1/auth/me/. */
export function ingestSchemaStatus(status: unknown) {
  if (isSchemaStatus(status)) {
    useWorkspaceStatus.getState().setSchemaStatus(status);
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
