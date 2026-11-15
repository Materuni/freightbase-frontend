"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Card } from "@/components/primitives";
import { IconBuilding, IconChevronDown, IconSearch } from "@/components/icons";
import { type BranchBalanceRow } from "@/components/branches/types";

function formatAmount(v: string | number | undefined, code: string) {
  const n = Number(v ?? 0);
  if (code === "USD") return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function amountClass(value: string | number | undefined) {
  return Number(value ?? 0) < 0 ? "text-error-600" : "text-ink-900";
}

function formatCompact(value: number) {
  return new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Scalable branch overview: totals remain visible while branch rows live in
 * a compact, searchable, fixed-height table. */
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

  const totals = useMemo(() => rows.reduce((sum, branch) => ({
    tzs: sum.tzs + Number(branch.balance_tzs ?? 0),
    usd: sum.usd + Number(branch.balance_usd ?? 0),
    zmw: sum.zmw + Number(branch.balance_kwacha ?? 0),
  }), { tzs: 0, usd: 0, zmw: 0 }), [rows]);

  const visibleRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...rows]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((branch) => !normalized || branch.name.toLowerCase().includes(normalized));
  }, [query, rows]);

  if (!loaded || !canViewAll) return null;

  return (
    <Card className="overflow-hidden p-0">
      <div className={`flex items-center gap-3 px-5 py-3 ${expanded ? "border-b border-ink-100" : ""}`}>
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-controls="branch-balances-content"
          className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-xl text-left outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <IconBuilding className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="ui-section-title block text-ink-900">Branch balances</span>
              <span className="ui-supporting block text-ink-400">
                {loading ? "Loading balances…" : `${rows.length} branch${rows.length !== 1 ? "es" : ""}`}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-3">
            {!expanded && !loading && rows.length > 0 && (
              <span className="hidden items-center gap-1.5 lg:flex" aria-label="Balance totals preview">
                <PreviewTotal currency="TZS" value={totals.tzs} tone="brand" />
                <PreviewTotal currency="USD" value={totals.usd} tone="accent" />
                <PreviewTotal currency="ZMW" value={totals.zmw} tone="ink" />
              </span>
            )}
            <span className="flex items-center gap-2 text-xs font-semibold text-brand-700">
              {expanded ? "Hide" : "View balances"}
              <IconChevronDown className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
            </span>
          </span>
        </button>

      </div>

      <div id="branch-balances-content" hidden={!expanded}>
        {loading && (
          <div className="space-y-2 p-5">
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-14 animate-pulse rounded-xl bg-ink-100" />)}
            </div>
            {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-ink-100" />)}
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-ink-500">No branch balance data available.</div>
        )}

        {!loading && rows.length > 0 && (
          <>
          {rows.length > 6 && (
          <div className="border-b border-ink-100 px-5 py-2.5"><label className="relative block w-full sm:w-64">
            <span className="sr-only">Search branches</span>
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search branches…"
              className="h-9 w-full rounded-xl border border-ink-200 bg-ink-50 pl-9 pr-3 text-xs text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />
          </label></div>
          )}
          <div className="max-h-72 overflow-auto">
            <table className="w-full min-w-[440px] text-sm">
              <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm dark:bg-ink-100/95">
                <tr className="border-b border-ink-100 text-left text-ink-400">
                  <th className="w-full px-5 py-2.5">Branch</th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-right"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-500" />TZS</span></th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-right"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent-500" />USD</span></th>
                  <th className="whitespace-nowrap pl-4 pr-5 py-2.5 text-right"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink-400" />ZMW</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {visibleRows.map((branch) => (
                  <tr key={branch.id} className="transition-colors hover:bg-brand-50/35">
                    <td className="px-5 py-3 font-semibold text-ink-800">{branch.name}</td>
                    <BalanceCell value={branch.balance_tzs} currency="TZS" />
                    <BalanceCell value={branch.balance_usd} currency="USD" />
                    <BalanceCell value={branch.balance_kwacha} currency="ZMW" last />
                  </tr>
                ))}
              </tbody>
              {/* The totals sit under their own columns, at the foot of the table. */}
              {!query && (
                <tfoot className="sticky bottom-0 z-10 bg-ink-50/95 backdrop-blur-sm">
                  <tr className="border-t border-ink-200">
                    <td className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink-500">Total</td>
                    <TotalCell value={totals.tzs} currency="TZS" tone="brand" />
                    <TotalCell value={totals.usd} currency="USD" tone="accent" />
                    <TotalCell value={totals.zmw} currency="ZMW" tone="ink" last />
                  </tr>
                </tfoot>
              )}
            </table>
            {visibleRows.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-ink-400">No branches match “{query}”.</p>
            )}
          </div>
          </>
        )}
      </div>
    </Card>
  );
}

function TotalCell({ value, currency, tone, last = false }: { value: number; currency: string; tone: "brand" | "accent" | "ink"; last?: boolean }) {
  const color = value < 0 ? "text-error-600" : tone === "brand" ? "text-brand-700" : tone === "accent" ? "text-accent-700" : "text-ink-800";
  return (
    <td className={`${last ? "pl-4 pr-5" : "px-4"} whitespace-nowrap py-3 text-right text-sm font-bold tabular-nums ${color}`}>
      {formatAmount(value, currency)}
    </td>
  );
}

function PreviewTotal({ currency, value, tone }: { currency: string; value: number; tone: "brand" | "accent" | "ink" }) {
  const colors = tone === "brand"
    ? "bg-brand-50 text-brand-700"
    : tone === "accent"
      ? "bg-accent-50 text-accent-700"
      : "bg-ink-100 text-ink-600";
  return (
    <span className={`rounded-lg px-2 py-1 text-[11px] font-semibold tabular-nums ${colors}`} title={`${currency} ${formatAmount(value, currency)}`}>
      <span className="mr-1 text-[9px] font-bold uppercase opacity-70">{currency}</span>
      {formatCompact(value)}
    </span>
  );
}

function BalanceCell({ value, currency, last = false }: { value: string | number | undefined; currency: string; last?: boolean }) {
  return (
    <td className={`${last ? "pl-4 pr-5" : "px-4"} whitespace-nowrap py-3 text-right font-semibold tabular-nums ${amountClass(value)}`}>
      {formatAmount(value, currency)}
    </td>
  );
}
