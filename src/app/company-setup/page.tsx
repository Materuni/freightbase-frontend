"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardOnboardingPrompts } from "@/components/DashboardOnboardingPrompts";
import { Logo } from "@/components/Logo";
import { PageLoader } from "@/components/primitives";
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
  useWorkspaceStatusPoll();

  useEffect(() => {
    if (!hydrated) return;
    if (!access) {
      router.replace("/login");
      return;
    }
    if (status && !status.needs_company_setup) router.replace("/dashboard");
  }, [access, hydrated, router, status]);

  if (!hydrated || !access || !status) {
    return (
      <main className="grid min-h-dvh place-items-center bg-ink-50 px-6">
        <PageLoader fill={false} label="Loading company setup…" />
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
          onSkip={() => router.replace("/dashboard")}
          onSaved={() => router.replace("/dashboard")}
        />
      </section>
    </main>
  );
}
