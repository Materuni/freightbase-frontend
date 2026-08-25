"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { isWorkspaceNotReadyError, useWorkspaceReady, useWorkspaceStatus } from "@/lib/workspaceStatus";
import { Card, Badge, PageLoader } from "@/components/primitives";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { DashboardOnboardingPrompts } from "@/components/DashboardOnboardingPrompts";
import { MultiAreaChart } from "@/components/charts";
import { IconArrowRight, IconGrid } from "@/components/icons";

const money = (n: number) =>
  "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

function greeting(name: string | null) {
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = name?.trim().split(/\s+/)[0];
  if (!first || first.includes("@")) return hello;
  return `${hello}, ${first}`;
}

export default function Home() {
  const displayName = useAuth((s) => s.displayName);
  const canSeeBalances = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const workspaceReady = useWorkspaceReady();
  const schemaStatus = useWorkspaceStatus((s) => s.schemaStatus);
  const needsCompanySetup = useWorkspaceStatus((s) => s.payload?.needs_company_setup);
  const [a, setA] = useState<any>(null);
  const [ar, setAr] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceReady) return;
    api.get("/api/v1/analytics/")
      .then((r) => { setA(r.data); setErr(null); })
      .catch((e) => { if (!isWorkspaceNotReadyError(e)) setErr("Failed to load analytics"); });
    api.get("/api/v1/invoices/receivables/").then((r) => setAr(r.data)).catch(() => {});
  }, [workspaceReady]);

  const k = a?.kpis;
  const showSetupLoader = schemaStatus === "pending" && needsCompanySetup === false;

  if (showSetupLoader) {
    return <PageLoader label="Setting up your workspace…" />;
  }

  return (
    <div className="space-y-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconGrid /></span> {greeting(displayName)}
      </h1>

      <DashboardOnboardingPrompts />

      {err && <p className="text-red-500">{err}</p>}

      {canSeeBalances && <BranchBalancesCard />}

      {workspaceReady && !a && !err && <PageLoader />}

      {k && (
        <Card className="p-0">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            <Metric href="/invoices" label="Outstanding" value={money(k.outstanding)} />
            <Metric href="/cash" label="Approved, unpaid" value={String(k.cash_requests_unpaid ?? 0)} />
            <Metric href="/cash" label="Awaiting approval" value={String(k.cash_requests_pending)} />
            <Metric href="/trips" label="Trips in transit" value={String(k.active_trips)} last />
          </div>
        </Card>
      )}

      {a && (
        <Card className="p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-semibold text-ink-900">Billing vs collections</h2>
              <p className="mt-0.5 text-xs text-ink-400">Last 6 months</p>
            </div>
            <div className="flex gap-4 text-xs text-ink-500">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-500" /> Billed</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent-500" /> Paid</span>
            </div>
          </div>
          {a.monthly_revenue.length
            ? <MultiAreaChart data={a.monthly_revenue} series={[{ key: "billed", label: "Billed", color: "#009cd8" }, { key: "paid", label: "Paid", color: "#ff6c37" }]} />
            : <p className="py-12 text-center text-sm text-ink-400">No billing data yet.</p>}

          {ar && (
            <div className="mt-6 grid grid-cols-2 gap-px border-t border-ink-100 bg-ink-100 sm:grid-cols-4">
              {ar.aging.map((b: any) => (
                <div key={b.label} className="bg-white px-4 py-4">
                  <div className="text-xs text-ink-400">{b.label}</div>
                  <div className="mt-1 text-sm font-semibold tabular-nums text-ink-900">{money(b.value)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {a && (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="font-semibold text-ink-900">Recent invoices</h2>
            <Link href="/invoices" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
              All invoices <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {a.recent_invoices.map((r: any) => (
                <tr key={r.invoice_number} className="border-t border-ink-100 hover:bg-ink-50/60">
                  <td className="px-6 py-3 font-medium text-ink-800">{r.invoice_number}</td>
                  <td className="px-2 py-3 text-ink-600">{r.client}</td>
                  <td className="px-2 py-3 tabular-nums font-medium text-ink-800">{money(r.total_amount)}</td>
                  <td className="px-6 py-3 text-right"><Badge value={r.invoice_status} /></td>
                </tr>
              ))}
              {!a.recent_invoices.length && (
                <tr><td colSpan={4} className="border-t border-ink-100 px-6 py-10 text-center text-ink-400">No invoices yet.</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function Metric({ href, label, value, last }: { href: string; label: string; value: string; last?: boolean }) {
  return (
    <Link
      href={href}
      className={`px-5 py-5 transition hover:bg-ink-50 ${last ? "" : "border-b border-ink-100 lg:border-b-0 lg:border-r"}`}
    >
      <div className="text-xs font-medium text-ink-400">{label}</div>
      <div className="mt-1.5 text-xl font-semibold tabular-nums text-ink-900">{value}</div>
    </Link>
  );
}
