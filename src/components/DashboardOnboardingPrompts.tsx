"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";
import { BASE_DOMAIN, workspaceHandoffUrl } from "@/lib/tenant";
import { usePermissions } from "@/lib/permissions";
import { useAuth } from "@/lib/auth";
import { markWaitingForSchema, stashPendingHandoff, useWorkspaceStatus, type WorkspaceStatusPayload } from "@/lib/workspaceStatus";
import { Button, Field } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { CompanySizeField } from "@/components/CompanySizeField";
import { IconArrowRight, IconCheck } from "@/components/icons";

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

export function DashboardOnboardingPrompts({
  onSkip,
  onSaved,
  savedDestination = "/dashboard",
  embedded = false,
}: {
  onSkip?: () => void;
  onSaved?: () => void;
  /** Destination retained through a workspace-domain handoff. */
  savedDestination?: string;
  /** Render the shared form directly inside a first-run page instead of a modal. */
  embedded?: boolean;
} = {}) {
  const canSetup = usePermissions((s) => s.isOwnerOrAdmin);
  const setSession = useAuth((s) => s.setSession);
  const tenantName = useAuth((s) => s.tenantName);
  const status = useWorkspaceStatus((s) => s.payload);
  const setPayload = useWorkspaceStatus((s) => s.setPayload);

  const [companyName, setCompanyName] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [workspaceSubdomain, setWorkspaceSubdomain] = useState("");
  const [subEdited, setSubEdited] = useState(false);
  const [subStatus, setSubStatus] = useState<SubStatus>("idle");
  const [subReason, setSubReason] = useState("");
  const [suggestions, setSuggestions] = useState<SubSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionEdges, setSuggestionEdges] = useState({ start: true, end: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const seeded = useRef(false);
  const needsCompanySetup = status?.needs_company_setup;
  const currentSubdomain = status?.subdomain;
  const dirty = Boolean(status) && (
    companyName !== (status?.company_name || "")
    || companySize !== (status?.company_size || "")
    || workspaceSubdomain !== (status?.subdomain || "")
  );
  const confirmDiscard = useUnsavedChanges(dirty && !busy);

  useEffect(() => {
    if (!status || seeded.current) return;
    seeded.current = true;
    setCompanyName(status.company_name || "");
    setCompanySize(status.company_size || "");
    setWorkspaceSubdomain(status.subdomain || "");
  }, [status]);

  useEffect(() => {
    if (!needsCompanySetup) return;
    if (checkTimer.current) clearTimeout(checkTimer.current);
    const sub = workspaceSubdomain;
    if (!sub || sub.length < 3) { setSubStatus("idle"); return; }
    if (sub === currentSubdomain) { setSubStatus("available"); return; }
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
  }, [workspaceSubdomain, needsCompanySetup, currentSubdomain]);

  useEffect(() => {
    if (!needsCompanySetup) return;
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
          const next = apiList<SubSuggestion>(r.data?.suggestions);
          setSuggestions(next);
          if (!subEdited && next.length > 0) {
            setWorkspaceSubdomain(next[0].subdomain);
          }
        })
        .catch(() => setSuggestions([]))
        .finally(() => setSuggestionsLoading(false));
    }, 400);
    return () => { if (suggestTimer.current) clearTimeout(suggestTimer.current); };
  }, [companyName, needsCompanySetup, subEdited]);

  async function saveCompanySetup() {
    if (workspaceSubdomain && subStatus === "taken") return;
    setBusy(true); setErr(null);
    try {
      const { data } = await api.patch("/api/v1/auth/workspace/", {
        company_name: companyName.trim() || undefined,
        company_size: companySize || undefined,
        subdomain: workspaceSubdomain.trim() || undefined,
      });
      markWaitingForSchema();
      if (data.subdomain_changed && data.handoff_code && data.subdomain) {
        const path = `${window.location.pathname}${window.location.search}`;
        const next = onSaved ? savedDestination : (path || "/dashboard");
        if (data.schema_status === "ready") {
          window.location.href = workspaceHandoffUrl(data.subdomain, data.handoff_code, next, { setup: true });
          return;
        }
        stashPendingHandoff({ subdomain: data.subdomain, code: data.handoff_code, next });
      }
      setPayload(data as WorkspaceStatusPayload);
      setSetupOpen(false);
      if (data.company_name && data.company_name !== tenantName) {
        setSession({ tenantName: data.company_name });
      }
      onSaved?.();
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

  function slideSuggestions(direction: -1 | 1) {
    suggestionsRef.current?.scrollBy({ left: direction * 220, behavior: "smooth" });
  }

  function updateSuggestionEdges() {
    const row = suggestionsRef.current;
    if (!row) return;
    setSuggestionEdges({
      start: row.scrollLeft <= 2,
      end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 2,
    });
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(updateSuggestionEdges);
    window.addEventListener("resize", updateSuggestionEdges);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateSuggestionEdges);
    };
  }, [suggestions]);

  function skipCompanySetup() {
    if (!confirmDiscard()) return;
    setSetupOpen(false);
    onSkip?.();
  }

  if (!status) return null;

  const showFailed = status.schema_status === "failed";
  const showCompanySetup = canSetup && status.needs_company_setup && status.schema_status !== "failed";

  if (!showFailed && !showCompanySetup) return null;

  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={skipCompanySetup} disabled={busy}>
        Skip for now
      </Button>
      <Button type="submit" loading={busy} loadingLabel="Saving…"
        disabled={!companyName.trim() || !workspaceSubdomain || subStatus === "checking" || subStatus === "taken"}>
        {embedded ? "Save and open workspace" : "Save company details"}
      </Button>
    </>
  );

  const setupForm = (
    <form onSubmit={(e) => { e.preventDefault(); saveCompanySetup(); }} className="space-y-4">
      <Field label="Company name" name="company_name" value={companyName}
        onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Logistics Ltd" autoFocus required />
      <CompanySizeField value={companySize} onChange={setCompanySize} />
      <div>
        <span className="mb-1.5 block text-sm font-medium text-ink-700">Workspace address</span>
        <div className="flex items-stretch overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10">
          <input
            value={workspaceSubdomain}
            onChange={(e) => { setSubEdited(true); setWorkspaceSubdomain(slugifyLive(e.target.value)); }}
            className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-ink-800 outline-none"
            autoComplete="off"
            required
          />
          <span className="flex items-center whitespace-nowrap border-l border-ink-100 bg-ink-50 px-3 text-sm text-ink-400">.{BASE_DOMAIN}</span>
        </div>
        <div className="mt-1.5 text-xs">
          {subStatus === "checking" && <span className="text-ink-400">Checking availability…</span>}
          {subStatus === "available" && workspaceSubdomain && (
            <span className="flex items-center gap-1 text-emerald-600"><IconCheck className="h-3.5 w-3.5" /> Available</span>
          )}
          {subStatus === "taken" && <span className="text-red-600">{subReason || "That name is taken."}</span>}
        </div>
        {(suggestionsLoading || suggestions.length > 0) && (
          <div className="mt-3 rounded-xl border border-ink-100 bg-ink-50/70 p-3">
            <p className="mb-2 text-xs font-semibold text-ink-600">
              {subStatus === "taken" ? "Try an available address" : "Suggested workspace addresses"}
            </p>
            {suggestionsLoading && <p className="text-xs text-ink-400">Finding available names…</p>}
            {!suggestionsLoading && suggestions.length > 0 && (
              <div className="flex items-center gap-2">
                <button type="button" disabled={suggestionEdges.start} onClick={() => slideSuggestions(-1)} aria-label="Previous domain suggestions"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink-200 bg-white text-ink-500 shadow-sm transition hover:border-brand-300 hover:text-brand-700 disabled:cursor-default disabled:opacity-30">
                  <IconArrowRight className="h-3.5 w-3.5 rotate-180" />
                </button>
                <div ref={suggestionsRef} onScroll={updateSuggestionEdges} className="flex min-w-0 flex-1 gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {suggestions.filter((suggestion) => suggestion.available !== false).map((suggestion) => {
                    const active = workspaceSubdomain === suggestion.subdomain;
                    return (
                      <button
                        key={suggestion.subdomain}
                        type="button"
                        onClick={() => pickSuggestion(suggestion)}
                        title={suggestionLabel(suggestion.label)}
                        aria-pressed={active}
                        className={`shrink-0 rounded-lg border px-3 py-2 text-left text-xs transition ${
                          active
                            ? "border-brand-500 bg-white text-brand-800 shadow-sm ring-2 ring-brand-500/10"
                            : "border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50/50"
                        }`}
                      >
                        <span className="block font-semibold">{suggestion.subdomain}</span>
                        <span className="block text-[10px] uppercase tracking-wide opacity-70">{suggestionLabel(suggestion.label)}</span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" disabled={suggestionEdges.end} onClick={() => slideSuggestions(1)} aria-label="Next domain suggestions"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink-200 bg-white text-ink-500 shadow-sm transition hover:border-brand-300 hover:text-brand-700 disabled:cursor-default disabled:opacity-30">
                  <IconArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {err && <p className="text-sm font-medium text-error-700">{err}</p>}
      {embedded ? (
        <div className="flex flex-col-reverse gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
          {actions}
        </div>
      ) : (
        <ModalActions>{actions}</ModalActions>
      )}
    </form>
  );

  return (
    <>
      {showFailed && (
        <div className="rounded-2xl border border-error-200 bg-error-50 px-5 py-4">
          <p className="text-sm font-semibold text-error-800">Workspace setup failed</p>
          <p className="mt-1 text-sm text-error-700">Please refresh or contact support if this continues.</p>
        </div>
      )}

      {embedded ? (
        showCompanySetup && setupForm
      ) : (
        showCompanySetup && (
          <>
            <div className="flex flex-col gap-4 rounded-2xl border border-brand-200 bg-brand-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-ink-900">Finish setting up your company</p>
                <p className="mt-1 text-sm text-ink-500">Add your company name and choose the permanent address your team will use.</p>
              </div>
              <Button type="button" variant="secondary" className="shrink-0" onClick={() => setSetupOpen(true)}>
                Complete setup
              </Button>
            </div>
            <Modal
              open={setupOpen}
              onClose={() => { if (!busy) setSetupOpen(false); }}
              title="Set up your company"
              subtitle="Add your company name and confirm your workspace address."
              size="lg"
              overflow="visible"
            >
              {setupForm}
            </Modal>
          </>
        )
      )}
    </>
  );
}
