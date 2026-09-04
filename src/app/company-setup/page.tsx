"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardOnboardingPrompts } from "@/components/DashboardOnboardingPrompts";
import { Logo } from "@/components/Logo";
import { Button, PageLoader } from "@/components/primitives";
import { api } from "@/lib/api";
import { useAuth, useAuthHydrated } from "@/lib/auth";
import { useWorkspaceStatus, useWorkspaceStatusPoll } from "@/lib/workspaceStatus";

/**
 * First-run company setup lives on the tenant origin because changing the
 * workspace address requires an authenticated tenant session. Registration's
 * handoff sends new owners here before they see the dashboard.
 */
export default function CompanySetupPage() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const access = useAuth((state) => state.access);
  const status = useWorkspaceStatus((state) => state.payload);
  const setPayload = useWorkspaceStatus((state) => state.setPayload);
  const [slow, setSlow] = useState(false);
  const [checking, setChecking] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  useWorkspaceStatusPoll();

  useEffect(() => {
    if (!hydrated || !access || status) return;
    const timer = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(timer);
  }, [access, hydrated, retryKey, status]);

  useEffect(() => {
    if (!hydrated) return;
    if (!access) {
      router.replace("/login");
      return;
    }
    if (status && !status.needs_company_setup) router.replace("/dashboard");
  }, [access, hydrated, router, status]);

  async function retryLoading() {
    setChecking(true);
    setSlow(false);
    setLoadError(null);
    try {
      const { data } = await api.get("/api/v1/auth/workspace-status/");
      setPayload(data);
    } catch {
      setLoadError("We still can’t reach your workspace. Check your connection and try again.");
      setSlow(true);
    } finally {
      setChecking(false);
      setRetryKey((value) => value + 1);
    }
  }

  if (!hydrated || !access || (!status && !slow)) {
    return (
      <main className="grid min-h-dvh place-items-center bg-ink-50 px-6">
        <PageLoader fill={false} label="Loading company setup…" />
      </main>
    );
  }

  if (!status) {
    return (
      <main className="grid min-h-dvh place-items-center bg-ink-50 px-6">
        <section className="w-full max-w-md rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card">
          <Logo className="mx-auto h-8" />
          <h1 className="mt-7 font-display text-2xl font-extrabold text-ink-900">Setup is taking longer than expected</h1>
          <p className="mt-2 text-sm leading-6 text-ink-500">Your progress is safe. We can check the workspace again without restarting registration.</p>
          {loadError && <p role="alert" className="mt-4 rounded-xl bg-error-50 px-3 py-2.5 text-xs font-medium text-error-700">{loadError}</p>}
          <div className="mt-6 space-y-3">
            <Button type="button" loading={checking} loadingLabel="Checking…" onClick={retryLoading} className="w-full">Try again</Button>
            <Link href="/login" className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-ink-200 text-sm font-semibold text-ink-600 hover:bg-ink-50">Return to sign in</Link>
            <a href="mailto:support@shehena.co.tz?subject=Company%20setup%20help" className="inline-flex h-10 w-full items-center justify-center text-sm font-semibold text-brand-600 hover:text-brand-800">Contact support</a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-ink-50 px-6 py-12">
      <div className="absolute inset-x-0 top-0 h-1 brand-gradient" aria-hidden />
      <div className="absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-brand-100/70 blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 -right-24 -z-10 h-96 w-96 rounded-full bg-accent-100/60 blur-3xl" aria-hidden />

      <section className="w-full max-w-2xl rounded-3xl border border-ink-100 bg-white px-7 py-9 shadow-card sm:px-10">
        <Logo className="h-8" />
        <div className="mt-8 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">One last step</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">Set up your company</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Name your company and pick a workspace address. You can skip and finish this later.
          </p>
        </div>

        <p className="mt-6 text-sm text-ink-500">We’ll suggest an available address from your company name. You can edit it before continuing.</p>

        <DashboardOnboardingPrompts
          embedded
          savedDestination="/dashboard?welcome=1"
          onSkip={() => router.replace("/dashboard?welcome=1")}
          onSaved={() => router.replace("/dashboard?welcome=1")}
        />
      </section>
    </main>
  );
}
