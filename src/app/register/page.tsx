"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { IconArrowRight, IconCheck, IconShield } from "@/components/icons";
import { Button, Field } from "@/components/primitives";
import { api } from "@/lib/api";
import { PLATFORM_NAME } from "@/lib/brand";
import { workspaceUrl } from "@/lib/tenant";

type Stage = "account" | "phone" | "code" | "provisioning";

type RegisterResponse = {
  onboarding_token: string;
  onboarding_step: string;
  workspace_status: string;
  subdomain: string;
};

type CompleteResponse = {
  handoff_code: string;
  subdomain: string;
  workspace_domain: string;
  workspace_status: string;
};

const SESSION_KEY = "shehena_onboarding";
const STEPS: Array<{ id: Stage; label: string }> = [
  { id: "account", label: "Account" },
  { id: "phone", label: "Phone" },
  { id: "code", label: "Verify" },
  { id: "provisioning", label: "Workspace" },
];
const READY_STATUSES = new Set(["ready", "active", "complete", "completed", "provisioned", "succeeded"]);
const FAILED_STATUSES = new Set(["failed", "error"]);

function passwordScore(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, score);
}

function errorMessage(error: any, fallback: string) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (typeof data?.detail === "string") return data.detail;
  if (data && typeof data === "object") {
    const message = Object.values(data).flat().filter(Boolean).join(" ");
    if (message) return message;
  }
  return fallback;
}

function bearer(token: string) {
  // Prevent the shared API client from substituting or refreshing a workspace
  // session while this short-lived onboarding JWT is in use.
  return { headers: { Authorization: `Bearer ${token}` }, _onboarding: true } as any;
}

export default function RegisterPage() {
  const [stage, setStage] = useState<Stage>("account");
  const [form, setForm] = useState({
    admin_full_name: "",
    admin_email: "",
    admin_password: "",
    confirm_password: "",
    phone: "",
    code: "",
  });
  const [onboardingToken, setOnboardingToken] = useState("");
  const [handoffCode, setHandoffCode] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [schemaStatus, setSchemaStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (saved?.token) {
        setOnboardingToken(saved.token);
        setSubdomain(saved.subdomain || "");
        setHandoffCode(saved.handoffCode || "");
        setSchemaStatus(saved.schemaStatus || "");
        setForm((current) => ({ ...current, admin_email: saved.email || "", phone: saved.phone || "" }));
        setStage(saved.handoffCode ? "provisioning" : saved.phone ? "code" : "phone");
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const openWorkspace = useCallback((workspaceSubdomain: string, code: string) => {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.assign(`${workspaceUrl(workspaceSubdomain)}/handoff?code=${encodeURIComponent(code)}`);
  }, []);

  useEffect(() => {
    if (stage !== "provisioning" || !onboardingToken || !handoffCode || !subdomain) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let temporaryFailures = 0;

    const poll = async () => {
      try {
        const { data } = await api.get("/api/v1/auth/workspace-status/", bearer(onboardingToken));
        if (stopped) return;
        temporaryFailures = 0;
        const status = String(data.schema_status || "provisioning").toLowerCase();
        setSchemaStatus(status);
        if (READY_STATUSES.has(status)) {
          openWorkspace(data.subdomain || subdomain, handoffCode);
          return;
        }
        if (FAILED_STATUSES.has(status)) {
          setError("Workspace provisioning did not complete. Please contact support before trying again.");
          return;
        }
      } catch (pollError: any) {
        if (stopped) return;
        temporaryFailures += 1;
        if (pollError?.response?.status === 401 || temporaryFailures >= 8) {
          setError(errorMessage(pollError, "We could not check your workspace status. Please try again."));
          return;
        }
      }
      timer = setTimeout(poll, 2500);
    };

    poll();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [handoffCode, onboardingToken, openWorkspace, stage, subdomain]);

  async function createAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!form.admin_full_name.trim()) return setError("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.admin_email)) return setError("Enter a valid email address.");
    if (form.admin_password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.admin_password !== form.confirm_password) return setError("Passwords don't match.");

    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<RegisterResponse>("/api/v1/auth/register/", {
        admin_full_name: form.admin_full_name.trim(),
        admin_email: form.admin_email.trim().toLowerCase(),
        admin_password: form.admin_password,
      });
      setOnboardingToken(data.onboarding_token);
      setSubdomain(data.subdomain);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: data.onboarding_token,
        subdomain: data.subdomain,
        email: form.admin_email.trim().toLowerCase(),
      }));
      setStage("phone");
    } catch (requestError) {
      setError(errorMessage(requestError, "We couldn't create your account. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function requestOtp(event?: React.FormEvent) {
    event?.preventDefault();
    if (!form.phone.trim()) return setError("Enter the phone number that should receive the verification code.");
    if (!onboardingToken) return setError("Your onboarding session has expired. Please reload and register again.");

    setBusy(true);
    setError(null);
    try {
      await api.post("/api/v1/auth/otp/request/", { phone: form.phone.trim() }, bearer(onboardingToken));
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: onboardingToken,
        subdomain,
        email: form.admin_email,
        phone: form.phone.trim(),
      }));
      setCooldown(60);
      setStage("code");
    } catch (requestError) {
      setError(errorMessage(requestError, "We couldn't send the verification code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: React.FormEvent) {
    event.preventDefault();
    if (!form.code.trim()) return setError("Enter the verification code sent to your phone.");
    if (!onboardingToken) return setError("Your onboarding session has expired. Please reload and register again.");

    setBusy(true);
    setError(null);
    try {
      await api.post("/api/v1/auth/otp/verify/", {
        phone: form.phone.trim(),
        code: form.code.trim(),
      }, bearer(onboardingToken));
      const { data } = await api.post<CompleteResponse>(
        "/api/v1/auth/onboarding/complete/",
        undefined,
        bearer(onboardingToken),
      );
      setHandoffCode(data.handoff_code);
      setSubdomain(data.subdomain || subdomain);
      setSchemaStatus(String(data.workspace_status || "provisioning").toLowerCase());
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: onboardingToken,
        subdomain: data.subdomain || subdomain,
        email: form.admin_email,
        phone: form.phone.trim(),
        handoffCode: data.handoff_code,
        schemaStatus: String(data.workspace_status || "provisioning").toLowerCase(),
      }));
      setStage("provisioning");
    } catch (requestError) {
      setError(errorMessage(requestError, "We couldn't verify that code. Check it and try again."));
    } finally {
      setBusy(false);
    }
  }

  const activeIndex = STEPS.findIndex((item) => item.id === stage);
  const score = passwordScore(form.admin_password);

  return (
    <AuthSplitShell
      eyebrow="Start free"
      title={stage === "provisioning" ? "Preparing your workspace" : "Create your workspace"}
      subtitle={stage === "provisioning" ? "We're setting up a secure space for your team." : "No card required. Secure setup takes just a few minutes."}
      footer={stage !== "provisioning" ? (
        <p className="text-center text-sm text-ink-500">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-600 underline-offset-4 hover:underline">Sign in</Link>
        </p>
      ) : undefined}
    >
      <ol className="mb-8 flex items-center gap-2" aria-label="Registration progress">
        {STEPS.map((item, index) => {
          const done = index < activeIndex;
          const active = index === activeIndex;
          return (
            <li key={item.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={`h-1 rounded-full transition-colors ${done || active ? "bg-brand-500" : "bg-ink-200"}`} />
              <span className={`flex items-center gap-1 truncate text-[11px] font-medium ${active ? "text-ink-800" : "text-ink-400"}`}>
                {done && <IconCheck className="h-3 w-3 shrink-0 text-brand-600" />}
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>

      {stage === "account" && (
        <form onSubmit={createAccount} className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-ink-900">Create the owner account</h2>
            <p className="mt-1 text-sm text-ink-500">This person will manage the new workspace and invite the team.</p>
          </div>
          <Field
            label="Full name" name="name" autoComplete="name" autoFocus required
            placeholder="e.g. Amina Hassan" value={form.admin_full_name}
            onChange={(event) => setForm({ ...form, admin_full_name: event.target.value })}
          />
          <Field
            label="Work email" type="email" name="email" autoComplete="username" required
            placeholder="you@company.com" value={form.admin_email}
            onChange={(event) => setForm({ ...form, admin_email: event.target.value })}
            hint={`Email is unique across ${PLATFORM_NAME}.`}
          />
          <div>
            <Field
              label="Password" type="password" name="new-password" autoComplete="new-password" required minLength={8}
              value={form.admin_password}
              onChange={(event) => setForm({ ...form, admin_password: event.target.value })}
            />
            <div className="mt-2 flex gap-1" aria-label="Password strength">
              {[0, 1, 2, 3].map((index) => (
                <span key={index} className={`h-1 flex-1 rounded-full ${index < score ? score <= 1 ? "bg-error-500" : score === 2 ? "bg-warning-500" : "bg-success-500" : "bg-ink-200"}`} />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-400">At least 8 characters. Mix letters, numbers and symbols for a stronger password.</p>
          </div>
          <Field
            label="Confirm password" type="password" name="confirm-password" autoComplete="new-password" required minLength={8}
            value={form.confirm_password}
            onChange={(event) => setForm({ ...form, confirm_password: event.target.value })}
          />
          {error && <ErrorBanner message={error} />}
          <Button type="submit" loading={busy} loadingLabel="Creating account…" className="w-full">
            Continue to verification <IconArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-center text-xs text-ink-400">By continuing you agree to our Terms and Privacy Policy.</p>
        </form>
      )}

      {stage === "phone" && (
        <form onSubmit={requestOtp} className="space-y-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <IconShield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-ink-900">Verify your phone</h2>
            <p className="mt-1 text-sm text-ink-500">We'll send a short one-time code to confirm it's you.</p>
          </div>
          <Field
            label="Phone number" type="tel" name="phone" autoComplete="tel" autoFocus required maxLength={20}
            placeholder="+255 7XX XXX XXX" value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            hint="Include your country code. Code requests are limited to 3 per minute."
          />
          {error && <ErrorBanner message={error} />}
          <Button type="submit" loading={busy} loadingLabel="Sending code…" className="w-full">
            Send verification code <IconArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}

      {stage === "code" && (
        <form onSubmit={verifyOtp} className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-ink-900">Enter your verification code</h2>
            <p className="mt-1 text-sm text-ink-500">We sent it to <span className="font-semibold text-ink-700">{form.phone}</span>.</p>
          </div>
          <Field
            label="Verification code" name="one-time-code" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={10}
            placeholder="Enter code" value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value.replace(/\s/g, "") })}
            hint="Verification attempts are limited to 10 per minute."
            className="text-center font-mono text-lg tracking-[0.3em]"
          />
          {error && <ErrorBanner message={error} />}
          <Button type="submit" loading={busy} loadingLabel="Verifying…" className="w-full">Verify and create workspace</Button>
          <div className="flex items-center justify-between text-xs">
            <button type="button" onClick={() => { setError(null); setStage("phone"); }} className="font-semibold text-ink-500 hover:text-ink-800">Change phone</button>
            <button type="button" disabled={busy || cooldown > 0} onClick={() => requestOtp()} className="font-semibold text-brand-600 disabled:cursor-not-allowed disabled:text-ink-400">
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {stage === "provisioning" && (
        <div className="space-y-6 py-2 text-center" aria-live="polite">
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-50 text-brand-700">
            <span className="absolute inset-0 animate-ping rounded-3xl bg-brand-100 opacity-50" />
            <IconShield className="relative h-8 w-8" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-ink-900">Almost ready</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-500">We're securely provisioning your workspace. This page will open it automatically when setup finishes.</p>
          </div>
          <div className="rounded-2xl border border-ink-100 bg-ink-50/80 p-4 text-left">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Schema status</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-warning-50 px-2.5 py-1 text-xs font-semibold capitalize text-warning-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-warning-500" />
                {schemaStatus || "provisioning"}
              </span>
            </div>
            {subdomain && <p className="mt-3 truncate text-sm font-medium text-ink-700">Workspace: {subdomain}</p>}
          </div>
          {error && <ErrorBanner message={error} />}
          <p className="text-xs text-ink-400">Please keep this page open. It is safe to refresh while setup is in progress.</p>
        </div>
      )}
    </AuthSplitShell>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return <p role="alert" className="rounded-xl bg-error-50 px-3 py-2.5 text-xs font-medium leading-5 text-error-700">{message}</p>;
}
