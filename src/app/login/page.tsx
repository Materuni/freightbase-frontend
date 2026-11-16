"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { apexUrl, subdomain, workspaceUrlFromDomain } from "@/lib/tenant";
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

  // Arrived from Sign out: drop this domain's copy of the session too, so
  // nothing left here can carry the user back into a workspace.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("signed_out") !== "1") return;
    useAuth.getState().logout();
    usePermissions.getState().clear();
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  function goToWorkspace(w: Workspace) {
    window.location.href = `${workspaceUrlFromDomain(w.domain)}/handoff?code=${encodeURIComponent(w.code)}`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const onSubdomain = subdomain() !== null;
    try {
      if (onSubdomain) {
        // Already on a tenant's own subdomain — sign in directly, same origin.
        const { data } = await api.post("/api/v1/auth/login/", f);
        setSession({ access: data.access, refresh: data.refresh, email: data.email,
          tenantName: data.tenant?.name, role: data.role });
        setPermissions({ role: data.role ?? null, archetype: data.archetype ?? null });
        router.replace("/dashboard");
        return;
      }
      // On the apex — resolve which workspace(s) this account belongs to,
      // then hand off to the right subdomain to actually complete sign-in
      // (browser storage is per-origin, so the apex can't log them in itself).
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
      <AuthSplitShell insetVisual title="Choose your workspace" subtitle="This account belongs to more than one company.">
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

  return (
    <AuthSplitShell
      insetVisual
      title="Sign in to your workspace"
      subtitle="Enter your email and password to continue."
      footer={
        <p className="text-center text-sm text-ink-500">
          New to {PLATFORM_NAME}? <a href={`${apexUrl()}/register`} className="font-semibold text-brand-600 hover:underline">Create a workspace</a>
        </p>
      }
    >
      <form method="post" onSubmit={submit} className="space-y-4">
        <Field label="Email" placeholder="you@company.com" type="email" name="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoFocus />
        <Field label="Password" type="password" name="password" autoComplete="current-password" placeholder="Enter your password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        <div className="text-right"><Link href="/forgot-password" className="text-sm font-semibold text-brand-600 hover:underline">Forgot password?</Link></div>
        {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}
        <Button type="submit" loading={busy} loadingLabel="Signing in…" className="w-full">Sign in</Button>
      </form>
    </AuthSplitShell>
  );
}
