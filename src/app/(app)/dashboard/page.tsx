"use client";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { Card, Badge, PageLoader } from "@/components/primitives";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { MultiAreaChart, CHART_PRIMARY, CHART_HIGHLIGHT } from "@/components/charts";
import {
  IconArrowRight,
  IconCash,
  IconClock,
  IconGrid,
  IconInvoice,
  IconTruck,
} from "@/components/icons";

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
  const [a, setA] = useState<any>(null);
  const [ar, setAr] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.get("/api/v1/analytics/").then((r) => setA(r.data)).catch(() => setErr("Failed to load analytics"));
    api.get("/api/v1/invoices/receivables/").then((r) => setAr(r.data)).catch(() => {});
  }, []);

  if (err) return <p className="text-error-500">{err}</p>;

  const k = a?.kpis;

  return (
    <div className="space-y-8">
      <div>
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <IconGrid className="h-3.5 w-3.5" /> Operations overview
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">{greeting(displayName)}</h1>
          <p className="mt-1 text-sm text-ink-500">Here is what needs your attention today.</p>
        </div>
      </div>

      {canSeeBalances && <BranchBalancesCard />}

      {!a && <PageLoader />}

      {k && (
        <section aria-labelledby="dashboard-kpis">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="dashboard-kpis" className="text-sm font-semibold text-ink-800">At a glance</h2>
            <span className="text-xs text-ink-400">Live operational totals</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              href="/invoices"
              label="Outstanding"
              value={money(k.outstanding)}
              context="Across unpaid invoices"
              signal="Receivables"
              tone="brand"
              icon={IconInvoice}
            />
            <Metric
              href="/cash"
              label="Approved, unpaid"
              value={String(k.cash_requests_unpaid ?? 0)}
              context="Ready for disbursement"
              signal="Ready to pay"
              tone="success"
              icon={IconCash}
            />
            <Metric
              href="/cash"
              label="Awaiting approval"
              value={String(k.cash_requests_pending ?? 0)}
              context="Requests requiring review"
              signal="Needs attention"
              tone="warning"
              icon={IconClock}
            />
            <Metric
              href="/trips"
              label="Trips in transit"
              value={String(k.active_trips ?? 0)}
              context="Currently on the road"
              signal="Live operations"
              tone="accent"
              icon={IconTruck}
            />
          </div>
        </section>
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
            ? <MultiAreaChart data={a.monthly_revenue} series={[{ key: "billed", label: "Billed", color: CHART_PRIMARY }, { key: "paid", label: "Paid", color: CHART_HIGHLIGHT }]} />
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

type MetricTone = "brand" | "accent" | "success" | "warning";

const metricTones: Record<MetricTone, { surface: string; icon: string; signal: string }> = {
  brand: {
    surface: "bg-brand-50/70",
    icon: "bg-brand-100 text-brand-700",
    signal: "bg-brand-100 text-brand-700",
  },
  accent: {
    surface: "bg-accent-50/65",
    icon: "bg-accent-100 text-accent-700",
    signal: "bg-accent-100 text-accent-700",
  },
  success: {
    surface: "bg-success-50/65",
    icon: "bg-success-100 text-success-700",
    signal: "bg-success-100 text-success-700",
  },
  warning: {
    surface: "bg-warning-50/65",
    icon: "bg-warning-100 text-warning-700",
    signal: "bg-warning-100 text-warning-700",
  },
};

function Metric({
  href,
  label,
  value,
  context,
  signal,
  tone,
  icon: Icon,
}: {
  href: string;
  label: string;
  value: string;
  context: string;
  signal: string;
  tone: MetricTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}) {
  const colors = metricTones[tone];

  return (
    <Link
      href={href}
      className={`group relative isolate min-h-40 overflow-hidden rounded-2xl border border-ink-100 p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-ink-200 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${colors.surface}`}
    >
      <div className="absolute inset-0 -z-10 bg-white/70 dark:bg-ink-50/70" />
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${colors.icon}`}>
          <Icon className="h-5 w-5" />
        </span>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${colors.signal}`}>
          {signal}
        </span>
      </div>
      <div className="mt-3 text-xs font-semibold text-ink-500">{label}</div>
      <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-ink-900">{value}</div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <p className="text-xs leading-5 text-ink-500">{context}</p>
        <IconArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
      </div>
    </Link>
  );
}
