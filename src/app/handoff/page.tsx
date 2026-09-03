"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { useWorkspaceStatus, type WorkspaceStatusPayload } from "@/lib/workspaceStatus";
import { Logo } from "@/components/Logo";
import { Button, Spinner } from "@/components/primitives";
import { WorkspaceSetupExperience } from "@/components/WorkspaceSetupExperience";

type HandoffState = "loading" | "slow" | "error";

/**
 * Lands on a tenant's own subdomain after an apex sign-in. Exchanges the
 * one-time code (minted by /api/v1/auth/resolve/ on the apex) for a real
 * session scoped to THIS origin — the apex cannot do this itself, since
 * browser storage is per-origin.
 */
export default function HandoffPage() {
  return (
    <Suspense fallback={<HandoffStatus state="loading" onRetry={() => {}} />}>
      <HandoffExchange />
    </Suspense>
  );
}

function HandoffExchange() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuth((s) => s.setSession);
  const setPermissions = usePermissions((s) => s.setPermissions);
  const codeRef = useRef<string | null>(null);
  const [handoff] = useState(() => ({
    code: params.get("code"),
    next: params.get("next"),
    setup: params.get("setup") === "1",
  }));
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<HandoffState>("loading");

  useEffect(() => {
    const code = codeRef.current ?? handoff.code;
    if (!code) {
      setState("error");
      return;
    }
    codeRef.current = code;

    // A handoff code is a short-lived credential. Keep it in memory for a
    // possible retry, but remove it from the address bar and browser history.
    const cleanParams = new URLSearchParams(window.location.search);
    cleanParams.delete("code");
    const cleanQuery = cleanParams.toString();
    window.history.replaceState(
      { ...window.history.state },
      "",
      `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`,
    );

    const next = handoff.next;
    const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    const controller = new AbortController();
    const slowTimer = window.setTimeout(() => setState("slow"), 10_000);
    setState("loading");

    api.post("/api/v1/auth/handoff/", { code }, { signal: controller.signal, timeout: 30_000 })
      .then(async ({ data }) => {
        window.clearTimeout(slowTimer);
        setSession({ access: data.access, refresh: data.refresh, email: data.email,
          tenantName: data.tenant?.name, role: data.role });
        setPermissions({ role: data.role ?? null, archetype: data.archetype ?? null });
        try {
          const status = await api.get<WorkspaceStatusPayload>("/api/v1/auth/workspace-status/");
          useWorkspaceStatus.getState().setPayload(status.data);
        } catch {
          // The destination page has its own retry state if preloading fails.
        }
        router.replace(destination);
      })
      .catch((error) => {
        window.clearTimeout(slowTimer);
        if (error?.code !== "ERR_CANCELED") setState("error");
      });

    return () => {
      window.clearTimeout(slowTimer);
      controller.abort();
    };
    // setSession and setPermissions are stable Zustand actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, handoff, router]);

  if (handoff.setup && state === "loading") {
    return (
      <main className="grid min-h-dvh place-items-center bg-ink-50 px-6">
        <WorkspaceSetupExperience />
      </main>
    );
  }

  return <HandoffStatus state={state} onRetry={() => setAttempt((value) => value + 1)} />;
}

function HandoffStatus({ state, onRetry }: { state: HandoffState; onRetry: () => void }) {
  const waiting = state === "loading";
  const slow = state === "slow";

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-ink-50 px-6 py-12">
      <div className="absolute inset-x-0 top-0 h-1 brand-gradient" aria-hidden />
      <div className="absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-brand-100/70 blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 -right-24 -z-10 h-96 w-96 rounded-full bg-accent-100/60 blur-3xl" aria-hidden />

      <section className="w-full max-w-md rounded-3xl border border-ink-100 bg-white px-7 py-10 text-center shadow-card sm:px-10">
        <Logo className="mx-auto h-8" />

        <div className="mx-auto mt-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          {waiting ? (
            <Spinner className="h-7 w-7" />
          ) : slow ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-8 w-8" aria-hidden>
              <circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-8 w-8 text-error-600" aria-hidden>
              <circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v6M12 17h.01" />
            </svg>
          )}
        </div>

        <div className="mt-6" role="status" aria-live="polite">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-900">
            {waiting ? "Opening your workspace…" : slow ? "This is taking longer than usual" : "We couldn't open your workspace"}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-500">
            {waiting
              ? "Your secure workspace is almost ready."
              : slow
                ? "You can keep waiting, or try the secure connection again."
                : "The sign-in link may have expired or the connection was interrupted. Please try again."}
          </p>
        </div>

        {waiting ? (
          <div className="mx-auto mt-8 h-1 w-32 overflow-hidden rounded-full bg-brand-100" aria-hidden>
            <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-500" />
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button type="button" onClick={onRetry}>Try again</Button>
            <Link href="/login" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700">
              Return to sign in
            </Link>
            <a href="mailto:support@shehena.co.tz?subject=Workspace%20handoff%20help" className="inline-flex min-h-10 items-center justify-center px-3 py-2.5 text-sm font-semibold text-brand-600 hover:text-brand-800">
              Contact support
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
