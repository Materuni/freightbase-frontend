"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card, Badge } from "@/components/primitives";
import { Donut, Gauge, MultiAreaChart } from "@/components/charts";
import {
  IconRevenue, IconClock, IconTruck, IconFuel, IconArrowRight, IconFilter,
  IconShield, IconCash, IconMail,
} from "@/components/icons";

const money = (n: number) => "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
const compact = (n: number) => {
  const v = Number(n || 0);
  if (v >= 1e9) return (v / 1e9).toFixed(1) + "B";
  if (v >= 1e6) return (v / 1e6).toFixed(1) + "M";
  if (v >= 1e3) return (v / 1e3).toFixed(0) + "K";
  return String(v);
};

export default function Dashboard() {
  const tenantName = useAuth((s) => s.tenantName);
  const [a, setA] = useState<any>(null);
  const [ar, setAr] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  useEffect(() => {
    api.get("/api/v1/analytics/").then((r) => setA(r.data)).catch(() => setErr("Failed to load analytics"));
    api.get("/api/v1/invoices/receivables/").then((r) => setAr(r.data)).catch(() => {});
  }, []);

  const filteredInvoices = useMemo(() => {
    if (!a) return [];
    return statusFilter ? a.recent_invoices.filter((r: any) => r.invoice_status === statusFilter) : a.recent_invoices;
  }, [a, statusFilter]);

  if (err) return <p className="text-red-500">{err}</p>;
  if (!a) return <div className="grid h-64 place-items-center text-ink-400">Loading analytics…</div>;

  const k = a.kpis;
  const collectionRate = k.total_billed ? (k.total_paid / k.total_billed) * 100 : 0;
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const topClientsTotal = a.top_clients.reduce((s: number, c: any) => s + c.billed, 0) || 1;

  const TILES = [
    { label: "Revenue billed", value: money(k.total_billed), badge: `${Math.round(collectionRate)}% collected`, tone: "brand", Icon: IconRevenue },
    { label: "Outstanding", value: money(k.outstanding), badge: `${k.invoices} invoices`, tone: "accent", Icon: IconClock },
    { label: "Active trips", value: String(k.active_trips), badge: `of ${k.trips} total`, tone: "navy", Icon: IconTruck },
    { label: "Fuel spend", value: money(k.fuel_cost), badge: `${compact(k.fuel_liters)} L`, tone: "success", Icon: IconFuel },
  ];
  const TONE_CLS: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600", accent: "bg-accent-50 text-accent-600",
    navy: "bg-indigo-50 text-navy-600", success: "bg-emerald-50 text-emerald-600",
  };
  const BADGE_CLS: Record<string, string> = {
    brand: "bg-brand-50 text-brand-700", accent: "bg-accent-50 text-accent-600",
    navy: "bg-ink-100 text-ink-600", success: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-ink-900 p-7 text-white">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-accent-500/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-sm text-ink-400">{today}</div>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{tenantName ?? "Workspace"}</h1>
            <p className="mt-1 text-ink-300">Operations overview across your isolated workspace.</p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TILES.map((t) => (
          <Card key={t.label} className="p-5">
            <div className={`grid h-12 w-12 place-items-center rounded-xl ${TONE_CLS[t.tone]}`}><t.Icon className="h-5 w-5" /></div>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <div className="text-sm text-ink-500">{t.label}</div>
                <div className="mt-1 text-2xl font-extrabold text-ink-900">{t.value}</div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${BADGE_CLS[t.tone]}`}>{t.badge}</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Statistics chart + Target gauge */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-ink-900">Statistics</h2>
              <p className="text-xs text-ink-400">Billed vs collected — last 6 months</p>
            </div>
            <div className="flex gap-4 text-xs text-ink-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Billed</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent-500" /> Paid</span>
            </div>
          </div>
          {a.monthly_revenue.length
            ? <MultiAreaChart data={a.monthly_revenue} series={[{ key: "billed", label: "Billed", color: "#009cd8" }, { key: "paid", label: "Paid", color: "#ff6c37" }]} />
            : <Empty />}
        </Card>

        <Card className="p-6">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-bold text-ink-900">Collection target</h2>
          </div>
          <p className="text-xs text-ink-400">Share of billed revenue collected so far</p>
          <div className="mt-4 flex justify-center">
            <Gauge value={collectionRate} label="Collected" size={168} />
          </div>
          <p className="mt-3 text-center text-sm text-ink-500">
            {collectionRate >= 70 ? "Strong collection pace — keep it up." : "Room to accelerate collection this month."}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-ink-100 pt-5 text-center">
            <div><div className="text-xs text-ink-400">Billed</div><div className="mt-1 text-sm font-bold text-ink-900">{compact(k.total_billed)}</div></div>
            <div><div className="text-xs text-ink-400">Paid</div><div className="mt-1 text-sm font-bold text-emerald-600">{compact(k.total_paid)}</div></div>
            <div><div className="text-xs text-ink-400">Owed</div><div className="mt-1 text-sm font-bold text-accent-600">{compact(k.outstanding)}</div></div>
          </div>
        </Card>
      </div>

      {/* Top clients (demographic-style) + status snapshot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-bold text-ink-900">Top clients by billing</h2>
          <p className="mb-5 text-xs text-ink-400">Share of your top-billed accounts</p>
          <div className="space-y-4">
            {a.top_clients.map((c: any, i: number) => {
              const pct = Math.round((c.billed / topClientsTotal) * 100);
              return (
                <div key={c.name} className="flex items-center gap-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                    {c.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium text-ink-700">{c.name}</span>
                      <span className="ml-3 shrink-0 font-semibold text-ink-800">{money(c.billed)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full brand-gradient" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="w-10 shrink-0 text-right text-xs font-bold text-ink-400">{pct}%</span>
                </div>
              );
            })}
            {!a.top_clients.length && <Empty />}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 font-bold text-ink-900">Fleet status</h2>
          <Donut data={a.fleet_status} centerLabel="vehicles" size={140} />
        </Card>
      </div>

      {/* Donuts */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-6"><h2 className="mb-4 font-bold text-ink-900">Trip status</h2><Donut data={a.trip_status} centerLabel="trips" /></Card>
        <Card className="p-6"><h2 className="mb-4 font-bold text-ink-900">Invoice status</h2><Donut data={a.invoice_status} centerLabel="invoices" /></Card>
      </div>

      {/* Bond / Cash / Letters — stat row */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-400">Bond, cash & correspondence</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-navy-600"><IconShield className="h-5 w-5" /></div>
            <div className="mt-4"><div className="text-sm text-ink-500">Bond files</div><div className="mt-1 text-2xl font-extrabold text-ink-900">{k.bond_files}</div></div>
            <div className="mt-2 text-xs text-ink-400">{k.bond_files_open} open · {k.chassis_released}/{k.chassis_units} chassis released · {k.chassis_exited} exited</div>
          </Card>
          <Card className="p-5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><IconCash className="h-5 w-5" /></div>
            <div className="mt-4"><div className="text-sm text-ink-500">Cash approved</div><div className="mt-1 text-2xl font-extrabold text-ink-900">{money(k.cash_amount_approved)}</div></div>
            <div className="mt-2 text-xs text-ink-400">{money(k.cash_amount_paid)} paid out · {k.cash_requests_pending} pending approval</div>
          </Card>
          <Card className="p-5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent-50 text-accent-600"><IconCash className="h-5 w-5" /></div>
            <div className="mt-4"><div className="text-sm text-ink-500">Container deposits held</div><div className="mt-1 text-2xl font-extrabold text-ink-900">{money(k.container_deposits_held)}</div></div>
            <div className="mt-2 text-xs text-ink-400">excludes already-refunded deposits</div>
          </Card>
          <Card className="p-5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><IconMail className="h-5 w-5" /></div>
            <div className="mt-4"><div className="text-sm text-ink-500">Letters</div><div className="mt-1 text-2xl font-extrabold text-ink-900">{k.letters_sent} sent</div></div>
            <div className="mt-2 text-xs text-ink-400">{k.letters_pending} awaiting approval</div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="p-6"><h2 className="mb-4 font-bold text-ink-900">Bond close status</h2><Donut data={a.bond_close_status} centerLabel="files" /></Card>
        <Card className="p-6"><h2 className="mb-4 font-bold text-ink-900">Cash approval status</h2><Donut data={a.cash_approval_status} centerLabel="requests" /></Card>
        <Card className="p-6"><h2 className="mb-4 font-bold text-ink-900">Letter status</h2><Donut data={a.letter_status} centerLabel="letters" /></Card>
      </div>

      {/* Accounts receivable aging */}
      {ar && (
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-ink-900">Accounts receivable — aging</h2>
              <p className="text-xs text-ink-400">Outstanding grouped by how overdue it is</p>
            </div>
            <div className="text-right">
              <div className="text-xl font-extrabold text-ink-900">{money(ar.total_outstanding)}</div>
              <div className="text-xs text-ink-400">total outstanding</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ar.aging.map((b: any, i: number) => {
              const tones = ["from-emerald-500 to-teal-600", "from-amber-500 to-orange-500", "from-orange-500 to-red-500", "from-red-500 to-rose-700"];
              return (
                <div key={b.label} className={`rounded-2xl bg-gradient-to-br ${tones[i]} p-4 text-white`}>
                  <div className="text-xs font-medium opacity-85">{b.label}</div>
                  <div className="mt-1 text-lg font-extrabold">{money(b.value)}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Recent invoices */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-ink-100 p-6 pb-4">
          <div>
            <h2 className="font-bold text-ink-900">Recent invoices</h2>
            <p className="text-xs text-ink-400">Latest activity across your workspace</p>
          </div>
          <div className="flex items-center gap-2">
            <IconFilter className="h-4 w-4 text-ink-400" />
            <select value={statusFilter ?? ""} onChange={(e) => setStatusFilter(e.target.value || null)}
              className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-600 outline-none focus:border-brand-400">
              <option value="">All statuses</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially paid</option>
              <option value="sent">Sent</option>
              <option value="draft">Draft</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {filteredInvoices.map((r: any) => (
              <tr key={r.invoice_number} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                <td className="px-6 py-3 font-medium text-ink-800">{r.invoice_number}</td>
                <td className="px-2 py-3 text-ink-600">{r.client}</td>
                <td className="px-2 py-3 font-semibold text-ink-800">{money(r.total_amount)}</td>
                <td className="px-6 py-3 text-right"><Badge value={r.invoice_status} /></td>
              </tr>
            ))}
            {!filteredInvoices.length && <tr><td colSpan={4} className="p-6 text-center text-ink-400">No invoices match this filter.</td></tr>}
          </tbody>
        </table>
        <a href="/invoices" className="flex items-center justify-center gap-1.5 border-t border-ink-100 py-3 text-sm font-semibold text-brand-600 hover:bg-ink-50">
          View all invoices <IconArrowRight className="h-3.5 w-3.5" />
        </a>
      </Card>
    </div>
  );
}

function Empty() {
  return <div className="grid h-40 place-items-center text-sm text-ink-400">No data yet</div>;
}
