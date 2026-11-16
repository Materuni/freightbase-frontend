"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { consoleApi, apiError, day, money } from "@/lib/console";
import { Card } from "@/components/primitives";
import { Pagination } from "@/components/Pagination";
import { PageTitle } from "@/components/console/bits";

interface Payment {
  id: string; tenant: string; tenant_name: string; amount: string; currency: string; method_label: string;
  reference: string; paid_on: string; months: number; period_start: string | null; period_end: string | null;
  recorded_by: { name: string } | null; provider: string;
}
const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";

export default function ConsolePayments() {
  const [rows, setRows] = useState<Payment[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      consoleApi.get("/payments/", { params: { search: search.trim() || undefined, page, page_size: pageSize } })
        .then((r) => { setRows(r.data.results ?? []); setCount(r.data.count ?? 0); setError(null); })
        .catch((e) => setError(apiError(e, "Couldn't load payments.")))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, page, pageSize]);

  return (
    <div>
      <PageTitle title="Payments" subtitle="Subscription money received from workspaces. Record a payment from the workspace's page." />
      <Card className="overflow-hidden p-0">
        <div className="border-b border-ink-100 px-4 py-3">
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search workspace or bank reference…"
            className="h-9 w-72 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm outline-none focus:border-brand-500 focus:bg-white" />
        </div>
        {error && <p className="m-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-ink-200 bg-ink-50">
              <tr><th className={th}>Paid on</th><th className={th}>Workspace</th><th className={`${th} text-right`}>Amount</th><th className={th}>Method</th><th className={th}>Covers</th><th className={th}>Recorded by</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">No payments recorded yet.</td></tr>}
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-ink-50/60">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{day(p.paid_on)}</td>
                  <td className="px-4 py-3"><Link href={`/workspaces/${p.tenant}`} className="font-semibold text-ink-900 hover:text-brand-600">{p.tenant_name}</Link></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(p.amount, p.currency)}</td>
                  <td className="px-4 py-3 text-ink-700">{p.method_label}{p.reference ? <span className="block text-xs text-ink-500">{p.reference}</span> : null}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{p.months} month{p.months === 1 ? "" : "s"}<span className="block text-xs text-ink-500">{day(p.period_start)} – {day(p.period_end)}</span></td>
                  <td className="px-4 py-3 text-ink-700">{p.recorded_by?.name ?? (p.provider === "manual" ? "—" : p.provider)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>
    </div>
  );
}
