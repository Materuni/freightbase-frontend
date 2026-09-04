"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { IconArrowRight } from "@/components/icons";
import { Button, Field } from "@/components/primitives";
import { api } from "@/lib/api";
import { PLATFORM_NAME } from "@/lib/brand";
import { apexUrl, subdomain as currentSubdomain, workspaceHandoffUrl, workspaceSubdomainFromDomain } from "@/lib/tenant";
import { WorkspaceSetupExperience } from "@/components/WorkspaceSetupExperience";

type Stage = "account" | "password" | "phone" | "code" | "provisioning";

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
const READY_STATUSES = new Set(["ready", "active", "complete", "completed", "provisioned", "succeeded"]);
const FAILED_STATUSES = new Set(["failed", "error"]);

function passwordScore(password: string) {
  if (!password) return 0;
  let score = 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  if (password.length >= 12) score += 1;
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
  const [apexHostConfirmed, setApexHostConfirmed] = useState(false);
  const [stage, setStage] = useState<Stage>("account");
  const [form, setForm] = useState({
    admin_full_name: "",
    admin_email: "",
    admin_password: "",
    phone: "",
    code: "",
  });
  const [onboardingToken, setOnboardingToken] = useState("");
  const [handoffCode, setHandoffCode] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [otpVerified, setOtpVerified] = useState(false);
  const [pollAttempt, setPollAttempt] = useState(0);

  useEffect(() => {
    if (currentSubdomain()) {
      window.location.replace(`${apexUrl()}/register`);
      return;
    }
    setApexHostConfirmed(true);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (saved?.token) {
        setOnboardingToken(saved.token);
        setSubdomain(saved.subdomain || "");
        setHandoffCode(saved.handoffCode || "");
        setOtpVerified(Boolean(saved.verified));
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
    const safeSubdomain = workspaceSubdomainFromDomain(workspaceSubdomain);
    if (!safeSubdomain) {
      setError("Your workspace is ready, but its address is invalid. Please contact support.");
      return;
    }
    sessionStorage.removeItem(SESSION_KEY);
    window.location.assign(workspaceHandoffUrl(safeSubdomain, code, "/company-setup?welcome=1"));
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
        if (READY_STATUSES.has(status)) {
          const readySubdomain = workspaceSubdomainFromDomain(data.workspace_domain)
            || workspaceSubdomainFromDomain(data.subdomain)
            || workspaceSubdomainFromDomain(subdomain);
          openWorkspace(readySubdomain || "", handoffCode);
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
  }, [handoffCode, onboardingToken, openWorkspace, pollAttempt, stage, subdomain]);

  async function createAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!form.admin_full_name.trim()) return setError("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.admin_email)) return setError("Enter a valid email address.");
    if (form.admin_password.length < 8) return setError("Password must be at least 8 characters.");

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

  function continueToPassword(event: React.FormEvent) {
    event.preventDefault();
    if (!form.admin_full_name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.admin_email)) return;
    setError(null);
    setStage("password");
  }

  function startFresh() {
    sessionStorage.removeItem(SESSION_KEY);
    setStage("account");
    setForm({ admin_full_name: "", admin_email: "", admin_password: "", phone: "", code: "" });
    setOnboardingToken("");
    setHandoffCode("");
    setSubdomain("");
    setCooldown(0);
    setOtpVerified(false);
    setError(null);
  }

  async function requestOtp(event?: React.FormEvent) {
    event?.preventDefault();
    if (!form.phone.trim()) return setError("Enter the phone number that should receive the verification code.");
    if (!onboardingToken) return setError("Your onboarding session has expired. Please reload and register again.");

    setBusy(true);
    setError(null);
    setOtpVerified(false);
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

  async function finishOnboarding() {
    if (!onboardingToken) return setError("Your onboarding session has expired. Please reload and register again.");

    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<CompleteResponse>(
        "/api/v1/auth/onboarding/complete/",
        undefined,
        bearer(onboardingToken),
      );
      const completedSubdomain = workspaceSubdomainFromDomain(data.workspace_domain)
        || workspaceSubdomainFromDomain(data.subdomain)
        || workspaceSubdomainFromDomain(subdomain);
      if (!completedSubdomain) {
        throw new Error("The API returned an invalid workspace address.");
      }
      setHandoffCode(data.handoff_code);
      setSubdomain(completedSubdomain);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: onboardingToken,
        subdomain: completedSubdomain,
        email: form.admin_email,
        phone: form.phone.trim(),
        verified: true,
        handoffCode: data.handoff_code,
        schemaStatus: String(data.workspace_status || "provisioning").toLowerCase(),
      }));
      setStage("provisioning");
    } catch (requestError) {
      setError(errorMessage(requestError, "Your phone is verified, but we couldn't create the workspace. Continue to try again."));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: React.FormEvent) {
    event.preventDefault();
    if (otpVerified) {
      await finishOnboarding();
      return;
    }
    if (!form.code.trim()) return setError("Enter the verification code sent to your phone.");
    if (!onboardingToken) return setError("Your onboarding session has expired. Please reload and register again.");

    setBusy(true);
    setError(null);
    try {
      await api.post("/api/v1/auth/otp/verify/", {
        phone: form.phone.trim(),
        code: form.code.trim(),
      }, bearer(onboardingToken));
      setOtpVerified(true);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: onboardingToken,
        subdomain,
        email: form.admin_email,
        phone: form.phone.trim(),
        verified: true,
      }));
    } catch (requestError) {
      setError(errorMessage(requestError, "We couldn't verify that code. Check it and try again."));
      setBusy(false);
      return;
    }
    setBusy(false);
    await finishOnboarding();
  }

  const score = passwordScore(form.admin_password);
  const identityReady = Boolean(
    form.admin_full_name.trim()
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.admin_email),
  );
  const passwordReady = identityReady && form.admin_password.length >= 8;
  const phoneReady = Boolean(form.phone.trim());
  const accountStep = stage === "account" || stage === "password";

  // Avoid flashing or running the registration UI on a tenant origin while
  // the browser is being redirected to the apex registration page.
  if (!apexHostConfirmed) return null;

  return (
    <AuthSplitShell
      insetVisual
      title={stage === "provisioning" ? "Creating your workspace…" : stage === "phone" || stage === "code" ? "Confirm it’s you" : "Create your account"}
      subtitle={stage === "provisioning"
        ? "We’ll open it automatically as soon as it’s ready."
        : stage === "code"
          ? <>We sent a code to <span className="font-semibold text-ink-700">{form.phone}</span>.</>
        : stage === "phone"
          ? "Enter your phone number and we'll send you a verification code."
          : stage === "password"
            ? "Create a secure password to protect your account."
            : "Start with your name and work email."}
      footer={stage !== "provisioning" ? (
        <div className="space-y-3 text-center">
          <p className="text-sm text-ink-500">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-600 underline-offset-4 hover:underline">Sign in</Link>
          </p>
          {(stage === "phone" || stage === "code") && (
            <button type="button" onClick={startFresh} className="text-sm font-semibold text-brand-600 underline-offset-4 hover:underline">
              Start fresh to create your workspace
            </button>
          )}
        </div>
      ) : undefined}
    >
      {accountStep && (
        <form method="post" onSubmit={stage === "account" ? continueToPassword : createAccount} className="space-y-5">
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
          {stage === "password" && (
            <div>
              <Field
                label="Password" type="password" name="new-password" autoComplete="new-password" autoFocus required minLength={8}
                placeholder="Create a secure password"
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
          )}
          {error && <ErrorBanner message={error} />}
          <Button
            type="submit"
            disabled={stage === "account" ? !identityReady : !passwordReady}
            loading={busy}
            loadingLabel="Creating account…"
            className="w-full disabled:bg-ink-100 disabled:text-ink-400 disabled:opacity-100 disabled:shadow-none"
          >
            {stage === "account" ? "Continue" : "Create account"}
          </Button>
          <p className="text-center text-xs text-ink-400">By continuing you agree to our Terms and Privacy Policy.</p>
        </form>
      )}

      {(stage === "phone" || stage === "code") && (
        <form method="post" onSubmit={stage === "phone" ? requestOtp : verifyOtp} className="space-y-5">
          <Field
            label="Phone number" type="tel" name="phone" autoComplete="tel" autoFocus={stage === "phone"} required maxLength={20}
            placeholder="+255 7XX XXX XXX" value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            disabled={stage === "code"}
            hint="Include your country code. Code requests are limited to 3 per minute."
          />
          {stage === "code" && (
            <Field
              label="Verification code" name="one-time-code" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={10}
              placeholder="-  -  -  -  -  -" value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value.replace(/\s/g, "") })}
              hint="Enter the code we sent to your phone."
              className="h-14 rounded-2xl text-center font-mono !text-xl tracking-[0.35em] placeholder:tracking-[0.45em]"
            />
          )}
          {error && <ErrorBanner message={error} />}
          <Button type="submit" disabled={stage === "phone" && !phoneReady} loading={busy}
            loadingLabel={stage === "phone" ? "Sending code…" : otpVerified ? "Creating workspace…" : "Verifying…"} className="w-full">
            {stage === "phone" ? <>Send code <IconArrowRight className="h-4 w-4" /></> : otpVerified ? "Continue creating workspace" : "Verify and create workspace"}
          </Button>
          {stage === "code" && (
            <div className="flex flex-col items-center gap-3 text-xs sm:flex-row sm:justify-between">
              <button type="button" onClick={() => { setError(null); setOtpVerified(false); setStage("phone"); }} className="font-semibold text-ink-500 hover:text-ink-800">Change phone</button>
              <p className="text-ink-500">
                Didn’t get it?{" "}
                <button type="button" disabled={busy || cooldown > 0} onClick={() => requestOtp()} className="font-bold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline">
                  {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
                </button>
              </p>
            </div>
          )}
        </form>
      )}

      {stage === "provisioning" && (
        <div className="space-y-4">
          <WorkspaceSetupExperience compact />
          {error && <ErrorBanner message={error} />}
          {error && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" onClick={() => { setError(null); setPollAttempt((value) => value + 1); }} className="flex-1">
                Check again
              </Button>
              <Link href="/login" className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-ink-200 px-4 text-sm font-semibold text-ink-600 hover:bg-ink-50">
                Return to sign in
              </Link>
              <a href="mailto:support@shehena.co.tz?subject=Workspace%20provisioning%20help" className="inline-flex h-10 items-center justify-center px-3 text-sm font-semibold text-brand-600 hover:text-brand-800">
                Contact support
              </a>
            </div>
          )}
        </div>
      )}
    </AuthSplitShell>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return <p role="alert" className="rounded-xl bg-error-50 px-3 py-2.5 text-xs font-medium leading-5 text-error-700">{message}</p>;
}
