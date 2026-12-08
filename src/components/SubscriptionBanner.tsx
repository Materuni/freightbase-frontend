"use client";
/* Tells members when the workspace is unpaid. "limited" = read-only (the API
   refuses changes with 402 subscription_limited); "past_due" = still full
   access during the grace period. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";

export const SUBSCRIPTION_LIMITED_EVENT = "shehena:subscription-limited";

export function SubscriptionBanner() {
  const path = usePathname();
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const load = () => api.get("/api/v1/billing/subscription/").then((r) => setStatus(r.data?.status ?? null)).catch(() => {});
    load();
    window.addEventListener(SUBSCRIPTION_LIMITED_EVENT, load);
    return () => window.removeEventListener(SUBSCRIPTION_LIMITED_EVENT, load);
  }, []);

  if ((status !== "limited" && status !== "past_due") || path.startsWith("/billing")) return null;
  const limited = status === "limited";
  return (
    <div className={`mb-4 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
      limited ? "border-error-100 bg-error-50 text-error-700" : "border-warning-100 bg-warning-50 text-warning-700"}`}>
      <span className="min-w-0 flex-1">
        {limited
          ? <><strong>Read-only mode.</strong> Your subscription is unpaid, so you can view and export your data but not add or change anything.</>
          : <><strong>Payment due.</strong> Your paid period has ended. Pay soon to avoid read-only mode.</>}
      </span>
      <Link href="/billing" className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-ink-900 ring-1 ring-ink-200 hover:bg-ink-50">Pay now</Link>
    </div>
  );
}
