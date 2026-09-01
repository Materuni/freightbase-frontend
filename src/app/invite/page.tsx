"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { workspaceUrlFromDomain } from "@/lib/tenant";
import { Button, Field } from "@/components/primitives";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { PLATFORM_NAME } from "@/lib/brand";

function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s += 1;
  return Math.min(4, s);
}

export default function InvitePage() {
  return (
    <Suspense fallback={
      <AuthSplitShell title="Loading invite…" subtitle="Checking this invite link.">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </AuthSplitShell>
    }>
      <InviteAcceptForm />
    </Suspense>
  );
}

function InviteAcceptForm() {
  const params = useSearchParams();
  const code = params.get("code") || "";
  const [preview, setPreview] = useState<{
    email: string; tenant_name: string; role: string; needs_account: boolean;
  } | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [f, setF] = useState({ first_name: "", last_name: "", password: "" });
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!code) { setLoadErr("This invite link is missing a code."); return; }
    api.get("/api/v1/auth/invite/", { params: { code } })
      .then((r) => setPreview(r.data))
      .catch((e) => setLoadErr(e.response?.data?.detail || "This invite link is invalid or has expired."));
  }, [code]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!preview) return;
    if (preview.needs_account) {
      if (!f.first_name.trim() || !f.last_name.trim()) { setErr("Enter your first and last name."); return; }
      if (f.password.length < 8) { setErr("Password must be at least 8 characters."); return; }
      if (f.password !== confirm) { setErr("Passwords don't match."); return; }
    }
    setBusy(true); setErr(null);
    try {
      const { data } = await api.post("/api/v1/auth/invite/accept/", {
        code,
        first_name: f.first_name,
        last_name: f.last_name,
        password: f.password,
      });
      setOpening(true);
      window.location.href = `${workspaceUrlFromDomain(data.workspace_domain)}/handoff?code=${encodeURIComponent(data.handoff_code)}`;
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d?.detail === "string" ? d.detail : typeof d === "object" ? Object.values(d).flat().join(" ") : "Couldn't accept this invite.");
      setBusy(false);
    }
  }

  if (loadErr) {
    return (
      <AuthSplitShell title="Invite unavailable" subtitle={loadErr}
        footer={<p className="text-sm text-ink-500">Need an account? <Link href="/login" className="font-semibold text-brand-600">Sign in</Link></p>}>
        <Link href="/login" className="inline-flex items-center rounded-xl brand-gradient px-5 py-2.5 text-sm font-semibold text-white">Back to sign in</Link>
      </AuthSplitShell>
    );
  }

  if (opening) {
    return (
      <AuthSplitShell title="Opening your workspace…" subtitle="Signing you in.">
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          Please wait…
        </div>
      </AuthSplitShell>
    );
  }

  if (!preview) {
    return (
      <AuthSplitShell title="Loading invite…" subtitle="Checking this invite link.">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </AuthSplitShell>
    );
  }

  const score = passwordScore(f.password);

  return (
    <AuthSplitShell
      title={`Join ${preview.tenant_name}`}
      subtitle={`${preview.email} · ${preview.role} access. Create your name and password to get in.`}
      footer={<p className="text-sm text-ink-500">Already on {PLATFORM_NAME}? <Link href="/login" className="font-semibold text-brand-600">Sign in</Link></p>}
    >
      <form onSubmit={submit} className="space-y-4">
        {preview.needs_account && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" placeholder="e.g. Amina" name="given-name" autoComplete="given-name" value={f.first_name}
                onChange={(e) => setF({ ...f, first_name: e.target.value })} required autoFocus />
              <Field label="Last name" placeholder="e.g. Juma" name="family-name" autoComplete="family-name" value={f.last_name}
                onChange={(e) => setF({ ...f, last_name: e.target.value })} required />
            </div>
            <Field label="Password" placeholder="At least 8 characters" type="password" name="new-password" autoComplete="new-password" value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })} minLength={8} required />
            <div className="flex gap-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1 flex-1 rounded-full ${i < score ? "bg-brand-500" : "bg-ink-200"}`} />
              ))}
            </div>
            <Field label="Confirm password" placeholder="Re-enter your password" type="password" name="confirm-password" autoComplete="new-password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
          </>
        )}
        {err && <p className="text-sm text-error-600">{err}</p>}
        <Button type="submit" loading={busy} loadingLabel="Joining…" className="w-full">
          {preview.needs_account ? "Create account and join" : "Join workspace"}
        </Button>
      </form>
    </AuthSplitShell>
  );
}
