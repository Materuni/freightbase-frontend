"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, apiErrorMessage } from "@/lib/api";
import { apexUrl, workspaceHandoffUrl, subdomain } from "@/lib/tenant";
import { setOnboardingToken, clearOnboardingToken } from "@/lib/onboarding";
import { Button, Field } from "@/components/primitives";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { PhoneOtpStep } from "@/components/PhoneOtpStep";
import { PLATFORM_NAME } from "@/lib/brand";
import { IconCheck, IconArrowRight } from "@/components/icons";

const STEPS = [
  { id: "account", short: "Account", title: "Create your account", subtitle: "Full name, email, and password — then verify your phone." },
  { id: "phone", short: "Verify", title: "Verify your phone", subtitle: "Required before you can enter your workspace." },
] as const;

function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s += 1;
  return Math.min(4, s);
}

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ admin_full_name: "", admin_email: "", admin_password: "" });
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (subdomain()) {
      window.location.replace(`${apexUrl()}/register`);
    }
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const current = STEPS[step];
  const score = passwordScore(f.admin_password);

  async function registerAccount(e?: React.FormEvent) {
    e?.preventDefault();
    if (!f.admin_full_name.trim()) { setErr("Enter your full name."); return; }
    if (!f.admin_email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.admin_email)) { setErr("Enter a valid email."); return; }
    if (f.admin_password.length < 8) { setErr("Password must be at least 8 characters."); return; }

    setBusy(true); setErr(null);
    try {
      const { data } = await api.post("/api/v1/auth/register/", f);
      setOnboardingToken(data.onboarding_token);
      setStep(1);
    } catch (e: any) {
      setErr(apiErrorMessage(e, "Registration failed."));
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp() {
    setBusy(true); setErr(null);
    try {
      await api.post("/api/v1/auth/otp/request/", { phone });
      setOtpSent(true);
      setCountdown(60);
    } catch (e: any) {
      setErr(apiErrorMessage(e, "Could not send verification code."));
    } finally {
      setBusy(false);
    }
  }

  async function finishOnboarding() {
    setBusy(true); setErr(null);
    try {
      const { data } = await api.post("/api/v1/auth/onboarding/complete/");
      clearOnboardingToken();
      setOpening(true);
      window.location.href = workspaceHandoffUrl(data.subdomain, data.handoff_code);
    } catch (e: any) {
      setErr(apiErrorMessage(e, "Could not open workspace."));
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setBusy(true); setErr(null);
    try {
      await api.post("/api/v1/auth/otp/verify/", { phone, code: otpCode });
      setPhoneVerified(true);
      await finishOnboarding();
    } catch (e: any) {
      setErr(apiErrorMessage(e, "Verification failed."));
      setBusy(false);
    }
  }

  if (opening) {
    return (
      <AuthSplitShell eyebrow="One moment" title="Opening your workspace…" subtitle="Signing you in on your new workspace.">
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          Please wait…
        </div>
      </AuthSplitShell>
    );
  }

  return (
    <AuthSplitShell
      eyebrow="Start free"
      title="Create your workspace"
      subtitle="Starter trial, no card required."
      footer={
        <p className="text-center text-sm text-ink-500">
          Already have an account? <Link href="/login" className="font-semibold text-brand-600 underline-offset-4 hover:underline">Sign in</Link>
        </p>
      }
    >
      <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={`h-1 rounded-full transition-colors ${done || active ? "bg-brand-500" : "bg-ink-200"}`} />
              <span className={`flex items-center gap-1 truncate text-[11px] font-medium ${active ? "text-ink-800" : "text-ink-400"}`}>
                {done && <IconCheck className="h-3 w-3 shrink-0 text-brand-600" />}
                {s.short}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-ink-900">{current.title}</h2>
          <p className="mt-1 text-sm text-ink-500">{current.subtitle}</p>
        </div>

        {current.id === "account" && (
          <form onSubmit={registerAccount} className="space-y-4">
            <Field label="Full name" name="admin_full_name" autoComplete="name" value={f.admin_full_name}
              onChange={(e) => setF({ ...f, admin_full_name: e.target.value })} required autoFocus />
            <Field label="Email" type="email" name="email" autoComplete="username" value={f.admin_email}
              onChange={(e) => setF({ ...f, admin_email: e.target.value })} required hint={`Unique across ${PLATFORM_NAME}.`} />
            <div>
              <Field label="Password" type="password" name="new-password" value={f.admin_password}
                onChange={(e) => setF({ ...f, admin_password: e.target.value })} required minLength={8} autoComplete="new-password" />
              <div className="mt-2 flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full ${i < score ? (score <= 1 ? "bg-error-500" : score === 2 ? "bg-warning-500" : "bg-success-500") : "bg-ink-200"}`} />
                ))}
              </div>
            </div>
            {err && <p className="rounded-xl bg-error-50 px-3 py-2 text-xs font-medium text-error-700">{err}</p>}
            <Button type="submit" loading={busy} loadingLabel="Creating account…" className="w-full">
              Continue <IconArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        {current.id === "phone" && (
          <div className="space-y-4">
            <PhoneOtpStep
              phone={phone} onPhoneChange={setPhone} verified={phoneVerified}
              otpSent={otpSent} code={otpCode} onCodeChange={setOtpCode}
              countdown={countdown} onSendOtp={sendOtp} onVerify={verifyOtp} busy={busy}
            />
            {err && <p className="rounded-xl bg-error-50 px-3 py-2 text-xs font-medium text-error-700">{err}</p>}
            <button type="button" onClick={() => { setErr(null); setStep(0); }} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 hover:text-ink-800">
              Back
            </button>
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
}
