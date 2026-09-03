"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Field, Badge, PageLoader } from "@/components/primitives";
import { CompanySizeField } from "@/components/CompanySizeField";
import { workspaceHandoffUrl } from "@/lib/tenant";
import { markWaitingForSchema, stashPendingHandoff, useWorkspaceStatus, type WorkspaceStatusPayload } from "@/lib/workspaceStatus";
import { useAuth } from "@/lib/auth";

function message(error: any) {
  const data = error?.response?.data;
  return data?.detail ?? (data && typeof data === "object" ? Object.values(data).flat().join(" ") : "Could not update the workspace.");
}

export function WorkspaceSettingsForm() {
  const setPayload = useWorkspaceStatus((state) => state.setPayload);
  const setSession = useAuth((state) => state.setSession);
  const tenantName = useAuth((state) => state.tenantName);
  const [status, setStatus] = useState<any | null>(null);
  const [host, setHost] = useState<any | null>(null);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [form, setForm] = useState({ company_name: "", company_size: "", subdomain: "" });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get("/api/v1/auth/workspace-status/"),
      api.get("/api/v1/auth/workspace-host/"),
      api.get("/api/v1/auth/verify-token/"),
    ]).then(([statusResponse, hostResponse]) => {
      setStatus(statusResponse.data); setHost(hostResponse.data); setTokenValid(true);
      setForm({
        company_name: statusResponse.data.company_name ?? statusResponse.data.name ?? "",
        company_size: statusResponse.data.company_size ?? "",
        subdomain: hostResponse.data.subdomain ?? statusResponse.data.subdomain ?? "",
      });
    }).catch(() => setTokenValid(false));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError(null); setNotice(null);
    try {
      const { data } = await api.patch("/api/v1/auth/workspace/", form);
      markWaitingForSchema();
      if (data.subdomain_changed && data.handoff_code && data.subdomain) {
        const next = "/settings?tab=workspace";
        if (data.schema_status === "ready") {
          window.location.href = workspaceHandoffUrl(data.subdomain, data.handoff_code, next, { setup: true });
          return;
        }
        stashPendingHandoff({ subdomain: data.subdomain, code: data.handoff_code, next });
      }
      setPayload(data as WorkspaceStatusPayload);
      if (data.company_name && data.company_name !== tenantName) setSession({ tenantName: data.company_name });
      setStatus((current: any) => ({ ...current, ...data }));
      setNotice(data.subdomain_changed ? "Workspace saved. We’re moving you to the new address…" : "Workspace settings saved.");
    } catch (reason) { setError(message(reason)); }
    finally { setSaving(false); }
  }

  if (tokenValid === null) return <PageLoader fill={false} label="Loading workspace…" />;
  return <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
    <Card className="p-6"><h2 className="text-lg font-bold text-ink-900">Workspace identity</h2><p className="mt-1 text-sm text-ink-500">Update the company name and team address presented throughout Shehena.</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <Field label="Company name" placeholder="e.g. Freightbase Logistics Ltd" value={form.company_name} onChange={(event) => setForm({ ...form, company_name: event.target.value })} required />
        <CompanySizeField value={form.company_size} onChange={(company_size) => setForm({ ...form, company_size })} />
        <Field label="Subdomain" placeholder="e.g. freightbase" value={form.subdomain} onChange={(event) => setForm({ ...form, subdomain: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} required hint={host?.host ? `Current host: ${host.host}` : "Your team's workspace address."} />
        {notice && <p className="rounded-xl bg-success-50 px-4 py-3 text-sm text-success-700">{notice}</p>}
        {error && <p className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>}
        <div className="flex justify-end"><Button type="submit" loading={saving}>Save workspace</Button></div>
      </form>
    </Card>
    <Card className="p-5"><h3 className="font-bold text-ink-900">Connection status</h3><div className="mt-4 space-y-4"><div><div className="text-xs text-ink-400">Access token</div><div className="mt-1"><Badge value={tokenValid ? "active" : "invalid"} /></div></div><div><div className="text-xs text-ink-400">Workspace</div><div className="mt-1 text-sm font-semibold text-ink-800">{status?.name ?? status?.company_name ?? "Current workspace"}</div></div><div><div className="text-xs text-ink-400">Host</div><div className="mt-1 break-all text-sm font-semibold text-ink-800">{host?.host ?? host?.domain ?? "—"}</div></div></div></Card>
  </div>;
}
