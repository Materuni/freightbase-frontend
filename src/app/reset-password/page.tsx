"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { Button, Field } from "@/components/primitives";

function ResetPasswordForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uid = params.get("uid") ?? params.get("user") ?? "";
  const token = params.get("token") ?? "";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) { setError("Use at least eight characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (!uid || !token) { setError("This reset link is incomplete or invalid."); return; }
    setBusy(true); setError(null);
    try { await api.post("/api/v1/auth/password-reset/confirm/", { uid, token, new_password: password }); setDone(true); }
    catch (reason: any) { setError(reason.response?.data?.detail ?? "This link may have expired. Request a new reset link."); }
    finally { setBusy(false); }
  }

  return <AuthSplitShell title={done ? "Password updated" : "Choose a new password"} subtitle={done ? "You can now sign in using your new password." : "Use a strong password that you do not use elsewhere."} footer={<p className="text-center text-sm text-ink-500"><Link href="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link></p>}>
    {done ? <Link href="/login" className="block rounded-xl bg-deep-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-deep-700">Continue to sign in</Link> :
      <form onSubmit={submit} className="space-y-4"><Field label="New password" placeholder="At least 8 characters" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required autoFocus /><Field label="Confirm password" placeholder="Re-enter your new password" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required />{error && <p className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>}<Button type="submit" loading={busy} className="w-full">Update password</Button></form>}
  </AuthSplitShell>;
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<AuthSplitShell title="Opening reset link…" subtitle="Please wait while we validate your link."><div className="h-1.5 animate-pulse rounded-full bg-brand-200" /></AuthSplitShell>}><ResetPasswordForm /></Suspense>;
}
