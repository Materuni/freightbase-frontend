"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { Button, Field } from "@/components/primitives";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try { await api.post("/api/v1/auth/password-reset/", { email }); setSent(true); }
    catch { setError("We could not submit the request. Please try again."); }
    finally { setBusy(false); }
  }

  return <AuthSplitShell title="Reset your password" subtitle="Enter your account email and we’ll send the next steps." footer={<p className="text-center text-sm text-ink-500"><Link href="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link></p>}>
    {sent ? <div className="rounded-2xl border border-success-100 bg-success-50 p-5"><h2 className="font-bold text-success-700">Check your email</h2><p className="mt-1 text-sm text-success-700">If an account exists for {email}, reset instructions have been sent.</p></div> :
      <form onSubmit={submit} className="space-y-5"><Field label="Email address" placeholder="you@company.com" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus />{error && <p className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>}<Button type="submit" loading={busy} className="w-full">Send reset instructions</Button></form>}
  </AuthSplitShell>;
}
