"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { PageLoader } from "@/components/primitives";
import { markWaitingForSchema, SETUP_LOADER_LABEL } from "@/lib/workspaceStatus";

/**
 * Lands on a tenant's own subdomain after an apex sign-in. Exchanges the
 * one-time code (minted by /api/v1/auth/resolve/ on the apex) for a real
 * session scoped to THIS origin — the apex cannot do this itself, since
 * browser storage is per-origin.
 */
export default function HandoffPage() {
  return (
    <Suspense fallback={<PageLoader label="Please wait…" />}>
      <HandoffExchange />
    </Suspense>
  );
}

function HandoffExchange() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuth((s) => s.setSession);
  const setPermissions = usePermissions((s) => s.setPermissions);
  const [state, setState] = useState<"loading" | "error">("loading");
  const [message, setMessage] = useState("");
  const setup = params.get("setup") === "1";

  useEffect(() => {
    if (setup) markWaitingForSchema();

    const code = params.get("code");
    if (!code) { setState("error"); setMessage("Missing sign-in code."); return; }

    const next = params.get("next");
    const destination = next && next.startsWith("/") ? next : "/dashboard";

    api.post("/api/v1/auth/handoff/", { code })
      .then(({ data }) => {
        setSession({ access: data.access, refresh: data.refresh, email: data.email,
          tenantName: data.tenant?.name, role: data.role });
        setPermissions({ role: data.role ?? null, archetype: data.archetype ?? null });
        router.replace(destination);
      })
      .catch((e) => {
        setState("error");
        setMessage(e.response?.data?.detail ?? "This sign-in link is no longer valid.");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (setup && state === "loading") {
    return <PageLoader label={SETUP_LOADER_LABEL} />;
  }

  return <HandoffStatus state={state} message={message} />;
}

function HandoffStatus({ state, message }: { state: "loading" | "error"; message?: string }) {
  return (
    <AuthSplitShell
      eyebrow={state === "loading" ? "One moment" : "Sign-in link expired"}
      title={state === "loading" ? "Signing you in…" : "Couldn't sign you in"}
      subtitle={state === "loading" ? "Completing sign-in on your workspace." : (message || "Please sign in again.")}
    >
      {state === "loading" ? (
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          Please wait…
        </div>
      ) : (
        <Link href="/login" className="inline-flex items-center gap-2 rounded-xl brand-gradient px-5 py-2.5 text-sm font-semibold text-white">
          Back to sign in
        </Link>
      )}
    </AuthSplitShell>
  );
}
