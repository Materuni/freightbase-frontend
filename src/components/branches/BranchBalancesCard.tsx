"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Card } from "@/components/primitives";
import { IconBuilding, IconChevronDown, IconSearch } from "@/components/icons";
import { type BranchBalanceRow } from "@/components/branches/types";

const CURRENCIES: Array<[string, keyof BranchBalanceRow]> = [["TZS", "balance_tzs"], ["USD", "balance_usd"], ["ZMW", "balance_kwacha"]];

function formatAmount(v: string | number | undefined, code: string) {
  const n = Number(v ?? 0);
  return code === "USD"
    ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}
const tone = (v: number) => (v < 0 ? "text-error-600" : "text-ink-900");

/**
 * Branch balances. One header line carries everything you need at a glance:
 * how many branches and the totals per currency (never added across
 * currencies). Opening it shows the branches in a table whose last row is
 * the same totals, under their own columns -- the totals are said once, in
 * one place each, instead of chips and a separate strip.
 */
export function BranchBalancesCard() {
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const loaded = usePermissions((s) => s.loaded);
  const [rows, setRows] = useState<BranchBalanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!loaded || !canViewAll) return;
    setLoading(true);
    api.get<BranchBalanceRow[]>("/api/v1/branches/balances-summary/")
      .then((r) => setRows(apiList(r.data)))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [loaded, canViewAll]);

  const totals = useMemo(() => CURRENCIES.map(([code, field]) => ({ code, value: rows.reduce((s, b) => s + Number(b[field] ?? 0), 0) })), [rows]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...rows].sort((a, b) => a.name.localeCompare(b.name))
      .filter((b) => !q || b.name.toLowerCase().includes(q) || b.branch_code?.toLowerCase().includes(q));
  }, [rows, query]);

  if (!loaded || !canViewAll) return null;

  return (
    <Card className="overflow-hidden p-0">
      {/* One line: what it is, how many, the totals, open / close. */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls="branch-balances-table"
        className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5 text-left outline-none transition hover:bg-ink-50/60 focus-visible:ring-4 focus-visible:ring-brand-500/20"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><IconBuilding className="h-4 w-4" /></span>
          <span className="min-w-0">
            <span className="block text-base font-semibold text-ink-900">Branch balances</span>
            <span className="block text-xs text-ink-500">{loading ? "Loading…" : `${rows.length} branch${rows.length === 1 ? "" : "es"} · totals across all`}</span>
          </span>
        </span>
        {!loading && rows.length > 0 && (
          <span className="grid grid-cols-3 gap-x-6 text-right">
            {totals.map((t) => (
              <span key={t.code} className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-400">{t.code}</span>
                <span className={`block text-sm font-bold tabular-nums ${tone(t.value)}`}>{formatAmount(t.value, t.code)}</span>
              </span>
            ))}
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-700">
          {expanded ? "Hide" : "By branch"}
          <IconChevronDown className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </span>
      </button>

      <div id="branch-balances-table" hidden={!expanded} className="border-t border-ink-100">
        {loading ? (
          <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded-lg bg-ink-100" />)}</div>
        ) : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-500">No branch balance data available.</p>
        ) : (
          <>
            {rows.length > 6 && (
              <div className="border-b border-ink-100 px-5 py-2.5">
                <label className="relative block w-full sm:w-64">
                  <span className="sr-only">Search branches</span>
                  <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search branch name or code…"
                    className="h-8 w-full rounded-lg border border-ink-200 bg-ink-50 pl-8 pr-3 text-xs text-ink-800 outline-none focus:border-brand-500 focus:bg-white" />
                </label>
              </div>
            )}
            <div className="max-h-80 overflow-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="sticky top-0 z-10 bg-ink-50">
                  <tr className="border-b border-ink-100 text-left text-xs font-medium text-ink-500">
                    <th className="px-5 py-2.5">Branch</th>
                    {CURRENCIES.map(([code]) => <th key={code} className="px-5 py-2.5 text-right">{code}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {visible.map((b) => (
                    <tr key={b.id} className="hover:bg-brand-50/40">
                      <td className="px-5 py-2.5">
                        <Link href={`/branches/${b.id}`} className="font-semibold text-ink-800 hover:text-brand-600">{b.name}</Link>
                        {b.branch_code ? <span className="ml-2 text-xs text-ink-400">{b.branch_code}</span> : null}
                      </td>
                      {CURRENCIES.map(([code, field]) => {
                        const v = Number(b[field] ?? 0);
                        return <td key={code} className={`px-5 py-2.5 text-right font-semibold tabular-nums ${tone(v)}`}>{formatAmount(v, code)}</td>;
                      })}
                    </tr>
                  ))}
                  {visible.length === 0 && (
                    <tr><td colSpan={4} className="px-5 py-8 text-center text-sm text-ink-400">No branches match “{query}”.</td></tr>
                  )}
                </tbody>
                {rows.length > 1 && !query && (
                  <tfoot className="sticky bottom-0 bg-white">
                    <tr className="border-t border-ink-200">
                      <td className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500">All branches</td>
                      {totals.map((t) => <td key={t.code} className={`px-5 py-2.5 text-right font-bold tabular-nums ${tone(t.value)}`}>{formatAmount(t.value, t.code)}</td>)}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
