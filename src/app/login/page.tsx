"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { apexUrl, subdomain, workspaceUrlFromDomain } from "@/lib/tenant";
import { fetchWorkspaceHost, type WorkspaceHostInfo } from "@/lib/workspaceHost";
import { Button, Field } from "@/components/primitives";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { PLATFORM_NAME } from "@/lib/brand";
import { IconArrowRight } from "@/components/icons";

interface Workspace { tenant_id: string; tenant_name: string; domain: string; role: string; code: string; }

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuth((s) => s.setSession);
  const setPermissions = usePermissions((s) => s.setPermissions);

  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null);
  const [hostSub, setHostSub] = useState<string | null>(null);
  const [hostInfo, setHostInfo] = useState<WorkspaceHostInfo | null>(null);
  const [hostLoading, setHostLoading] = useState(false);

  useEffect(() => {
    const sub = subdomain();
    setHostSub(sub);
    if (!sub) return;
    let cancelled = false;
    setHostLoading(true);
    fetchWorkspaceHost(sub)
      .then((data) => { if (!cancelled && data) setHostInfo(data); })
      .catch(() => { if (!cancelled) setHostInfo({ found: false, subdomain: sub }); })
      .finally(() => { if (!cancelled) setHostLoading(false); });
    return () => { cancelled = true; };
  }, []);

  function goToWorkspace(w: Workspace) {
    window.location.href = `${workspaceUrlFromDomain(w.domain)}/handoff?code=${encodeURIComponent(w.code)}`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const onSubdomain = hostSub !== null;
    try {
      if (onSubdomain) {
        const { data } = await api.post("/api/v1/auth/login/", f);
        setSession({ access: data.access, refresh: data.refresh, email: data.email,
          tenantName: data.tenant?.name, role: data.role });
        setPermissions({ role: data.role ?? null, archetype: data.archetype ?? null });
        router.replace("/dashboard");
        return;
      }
      const { data } = await api.post("/api/v1/auth/resolve/", f);
      const found: Workspace[] = data.workspaces;
      if (found.length === 1) { goToWorkspace(found[0]); return; }
      setWorkspaces(found);
    } catch (e: any) {
      const d = e.response?.data;
      const msg = d?.detail
        ?? (Array.isArray(d?.non_field_errors) ? d.non_field_errors[0] : d?.non_field_errors)
        ?? (typeof d === "object" && d ? Object.values(d).flat().join(" ") : null)
        ?? "Invalid credentials, or no access to this workspace.";
      setErr(typeof msg === "string" ? msg : "Invalid credentials, or no access to this workspace.");
    } finally { setBusy(false); }
  }

  if (workspaces) {
    return (
      <AuthSplitShell eyebrow="Almost there" title="Choose your workspace" subtitle="This account belongs to more than one company.">
        <div className="space-y-2.5">
          {workspaces.map((w) => (
            <button key={w.tenant_id} onClick={() => goToWorkspace(w)}
              className="flex w-full items-center justify-between rounded-xl border border-ink-200 p-4 text-left transition hover:border-brand-400 hover:bg-brand-50">
              <div>
                <div className="font-semibold text-ink-900">{w.tenant_name}</div>
                <div className="text-xs capitalize text-ink-500">{w.role}</div>
              </div>
              <IconArrowRight className="h-4 w-4 text-ink-400" />
            </button>
          ))}
        </div>
        <button onClick={() => setWorkspaces(null)} className="mt-4 text-sm font-medium text-ink-500 hover:text-ink-800">
          &larr; Use a different account
        </button>
      </AuthSplitShell>
    );
  }

  if (hostSub && hostLoading) {
    return (
      <AuthSplitShell eyebrow="One moment" title="Checking workspace…" subtitle="Verifying this address.">
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          Please wait…
        </div>
      </AuthSplitShell>
    );
  }

  if (hostSub && hostInfo && !hostInfo.found) {
    return (
      <AuthSplitShell
        eyebrow="Address not found"
        title="This workspace address is no longer active"
        subtitle={`${hostSub} may have been renamed or removed.`}
        footer={
          <p className="text-center text-sm text-ink-500">
            Need a new company workspace?{" "}
            <a href={`${apexUrl()}/register`} className="font-semibold text-brand-600 hover:underline">
              Create one on the main site
            </a>
          </p>
        }
      >
        <p className="text-sm text-ink-600">
          Sign in from the main site — we&apos;ll send you to your current workspace address automatically.
        </p>
        <a href={`${apexUrl()}/login`}
          className="mt-5 inline-flex w-full items-center justify-center rounded-xl brand-gradient px-5 py-2.5 text-sm font-semibold text-white">
          Sign in from {PLATFORM_NAME}
        </a>
      </AuthSplitShell>
    );
  }

  const workspaceTitle = hostSub && hostInfo?.found && hostInfo.tenant_name
    ? `Sign in to ${hostInfo.tenant_name}`
    : "Sign in to your workspace";

  return (
    <AuthSplitShell
      eyebrow={hostSub ? "Workspace sign-in" : "Welcome back"}
      title={workspaceTitle}
      subtitle={hostSub
        ? `Use your ${PLATFORM_NAME} account for this company.`
        : "Enter your email and password to continue."}
      footer={hostSub ? (
        <p className="text-center text-sm text-ink-500">
          Not your company?{" "}
          <a href={`${apexUrl()}/login`} className="font-semibold text-brand-600 hover:underline">
            Sign in from the main site
          </a>
        </p>
      ) : (
        <p className="text-center text-sm text-ink-500">
          New to {PLATFORM_NAME}?{" "}
          <a href={`${apexUrl()}/register`} className="font-semibold text-brand-600 hover:underline">Create a workspace</a>
        </p>
      )}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" name="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoFocus />
        <Field label="Password" type="password" name="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <Button type="submit" loading={busy} loadingLabel="Signing in…" className="w-full">Sign in</Button>
      </form>
    </AuthSplitShell>
  );
}
