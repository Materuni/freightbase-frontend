"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { BASE_DOMAIN, workspaceHandoffUrl } from "@/lib/tenant";
import { usePermissions } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import { Button, Field, Select } from "@/components/primitives";
import { IconCheck } from "@/components/icons";

type WorkspaceStatus = {
  schema_status: "pending" | "ready" | "failed";
  subdomain: string;
  workspace_domain: string;
  company_name: string;
  company_size: string;
  needs_company_setup: boolean;
};

const COMPANY_SIZE_OPTIONS = [
  { value: "", label: "Select team size (optional)" },
  { value: "1-10", label: "1–10 employees" },
  { value: "11-25", label: "11–25 employees" },
  { value: "26-50", label: "26–50 employees" },
  { value: "51-200", label: "51–200 employees" },
  { value: "201+", label: "201+ employees" },
];

function slugifyLive(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

type SubStatus = "idle" | "checking" | "available" | "taken";

type SubSuggestion = {
  subdomain: string;
  label: string;
  preview_domain: string;
  available: boolean;
};

const SUGGESTION_LABELS: Record<string, string> = {
  full: "Full name",
  medium: "Medium",
  short: "Short",
  initials: "Initials",
  compact: "Compact",
};

function suggestionLabel(label: string) {
  return SUGGESTION_LABELS[label] ?? label.replace(/-/g, " ");
}

export function DashboardOnboardingPrompts() {
  const canSetup = usePermissions((s) => s.isOwnerOrAdmin);
  const setSession = useAuth((s) => s.setSession);
  const tenantName = useAuth((s) => s.tenantName);

  const [status, setStatus] = useState<WorkspaceStatus | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [workspaceSubdomain, setWorkspaceSubdomain] = useState("");
  const [subEdited, setSubEdited] = useState(false);
  const [subStatus, setSubStatus] = useState<SubStatus>("idle");
  const [subReason, setSubReason] = useState("");
  const [suggestions, setSuggestions] = useState<SubSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dismissedSetup, setDismissedSetup] = useState(false);
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const { data } = await api.get("/api/v1/auth/workspace-status/");
        if (cancelled) return;
        setStatus(data);
        if (!subEdited) {
          setCompanyName(data.company_name || "");
          setCompanySize(data.company_size || "");
          setWorkspaceSubdomain(data.subdomain || "");
        }
        if (data.schema_status === "pending") {
          timer = setTimeout(poll, 3000);
        }
      } catch {
        if (!cancelled) timer = setTimeout(poll, 4000);
      }
    }

    poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [subEdited]);

  useEffect(() => {
    if (!status?.needs_company_setup || dismissedSetup) return;
    if (checkTimer.current) clearTimeout(checkTimer.current);
    const sub = workspaceSubdomain;
    if (!sub || sub.length < 3) { setSubStatus("idle"); return; }
    if (sub === status.subdomain) { setSubStatus("available"); return; }
    setSubStatus("checking");
    checkTimer.current = setTimeout(() => {
      api.get("/api/v1/auth/check-subdomain/", { params: { value: sub } })
        .then((r) => {
          setSubStatus(r.data.available ? "available" : "taken");
          setSubReason(r.data.reason || "");
        })
        .catch(() => setSubStatus("idle"));
    }, 400);
    return () => { if (checkTimer.current) clearTimeout(checkTimer.current); };
  }, [workspaceSubdomain, status, dismissedSetup]);

  useEffect(() => {
    if (!status?.needs_company_setup || dismissedSetup) return;
    if (suggestTimer.current) clearTimeout(suggestTimer.current);
    const name = companyName.trim();
    if (name.length < 2) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      return;
    }
    setSuggestionsLoading(true);
    suggestTimer.current = setTimeout(() => {
      api.get("/api/v1/auth/suggest-subdomains/", { params: { company_name: name } })
        .then((r) => {
          const next = r.data.suggestions ?? [];
          setSuggestions(next);
          if (!subEdited && next.length > 0) {
            setWorkspaceSubdomain(next[0].subdomain);
          }
        })
        .catch(() => setSuggestions([]))
        .finally(() => setSuggestionsLoading(false));
    }, 400);
    return () => { if (suggestTimer.current) clearTimeout(suggestTimer.current); };
  }, [companyName, status, dismissedSetup, subEdited]);

  async function saveCompanySetup() {
    if (workspaceSubdomain && subStatus === "taken") return;
    setBusy(true); setErr(null);
    try {
      const { data } = await api.patch("/api/v1/auth/workspace/", {
        company_name: companyName.trim() || undefined,
        company_size: companySize || undefined,
        subdomain: workspaceSubdomain.trim() || undefined,
      });
      if (data.subdomain_changed && data.handoff_code && data.subdomain) {
        const path = `${window.location.pathname}${window.location.search}`;
        window.location.href = workspaceHandoffUrl(data.subdomain, data.handoff_code, path || "/dashboard");
        return;
      }
      setStatus(data);
      setDismissedSetup(true);
      if (data.company_name && data.company_name !== tenantName) {
        setSession({ tenantName: data.company_name });
      }
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Could not save workspace details.");
    } finally {
      setBusy(false);
    }
  }

  function pickSuggestion(s: SubSuggestion) {
    setSubEdited(true);
    setWorkspaceSubdomain(s.subdomain);
  }

  if (!status) return null;

  const showProvisioning = status.schema_status === "pending";
  const showFailed = status.schema_status === "failed";
  const showCompanySetup = canSetup && status.needs_company_setup && !dismissedSetup && status.schema_status !== "failed";

  if (!showProvisioning && !showFailed && !showCompanySetup) return null;

  return (
    <div className="space-y-4">
      {showProvisioning && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/80 px-5 py-4">
          <span className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <div>
            <p className="text-sm font-semibold text-ink-900">Setting up your workspace…</p>
            <p className="mt-1 text-sm text-ink-500">
              Modules and data tables are still being prepared. Some pages may load slowly until this finishes — usually under a minute.
            </p>
          </div>
        </div>
      )}

      {showFailed && (
        <div className="rounded-2xl border border-error-200 bg-error-50 px-5 py-4">
          <p className="text-sm font-semibold text-error-800">Workspace setup failed</p>
          <p className="mt-1 text-sm text-error-700">Please refresh or contact support if this continues.</p>
        </div>
      )}

      {showCompanySetup && (
        <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-ink-900">Finish setting up your company</p>
          <p className="mt-1 text-sm text-ink-500">
            Add your company name and workspace address now, or skip and fill this in later when you add your first client.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Company name" name="company_name" value={companyName}
              onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Logistics Ltd" />
            <Select label="Company size" name="company_size" value={companySize}
              onChange={(e) => setCompanySize(e.target.value)} hint="Helps us tailor your workspace experience.">
              {COMPANY_SIZE_OPTIONS.map((opt) => (
                <option key={opt.value || "unset"} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Workspace address</span>
              <div className="flex items-stretch overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10">
                <input
                  value={workspaceSubdomain}
                  onChange={(e) => { setSubEdited(true); setWorkspaceSubdomain(slugifyLive(e.target.value)); }}
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-ink-800 outline-none"
                />
                <span className="flex items-center border-l border-ink-100 bg-ink-50 px-3 text-sm text-ink-400 whitespace-nowrap">.{BASE_DOMAIN}</span>
              </div>
              <div className="mt-1.5 text-xs">
                {subStatus === "checking" && <span className="text-ink-400">Checking availability…</span>}
                {subStatus === "available" && workspaceSubdomain && (
                  <span className="flex items-center gap-1 text-emerald-600"><IconCheck className="h-3.5 w-3.5" /> Available</span>
                )}
                {subStatus === "taken" && <span className="text-red-600">{subReason || "That name is taken."}</span>}
              </div>
              <div className="mt-3">
                <p className="mb-2 text-xs font-medium text-ink-500">Suggested addresses</p>
                {suggestionsLoading && (
                  <p className="text-xs text-ink-400">Finding available names…</p>
                )}
                {!suggestionsLoading && companyName.trim().length < 2 && (
                  <p className="text-xs text-ink-400">Type a company name for suggestions.</p>
                )}
                {!suggestionsLoading && companyName.trim().length >= 2 && suggestions.length === 0 && (
                  <p className="text-xs text-ink-400">No available suggestions — try a custom address above.</p>
                )}
                {!suggestionsLoading && suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((s) => {
                      const active = workspaceSubdomain === s.subdomain;
                      return (
                        <button
                          key={s.subdomain}
                          type="button"
                          onClick={() => pickSuggestion(s)}
                          title={suggestionLabel(s.label)}
                          className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                            active
                              ? "border-brand-500 bg-brand-50 text-brand-800"
                              : "border-ink-200 bg-ink-50 text-ink-700 hover:border-brand-300 hover:bg-brand-50/50"
                          }`}
                        >
                          <span className="block font-semibold">{s.subdomain}</span>
                          <span className="block text-[10px] uppercase tracking-wide opacity-70">{suggestionLabel(s.label)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            {err && <p className="text-xs font-medium text-error-700">{err}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setDismissedSetup(true)} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 hover:text-ink-800">
                Skip for now
              </button>
              <Button type="button" onClick={saveCompanySetup} loading={busy} loadingLabel="Saving…"
                disabled={Boolean(workspaceSubdomain) && subStatus === "taken"} className="flex-1">
                Save company details
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
