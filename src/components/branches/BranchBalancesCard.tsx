"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Card } from "@/components/primitives";
import { IconSearch } from "@/components/icons";
import { type BranchBalanceRow } from "@/components/branches/types";

function formatAmount(v: string | number | undefined, code: string) {
  const n = Number(v ?? 0);
  return code === "USD"
    ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** Thosmamis' row accents, in turn: each branch is easy to tell apart. */
const ACCENTS = [
  "border-l-emerald-500 bg-emerald-50/50",
  "border-l-sky-500 bg-sky-50/50",
  "border-l-violet-500 bg-violet-50/50",
  "border-l-orange-500 bg-orange-50/50",
  "border-l-indigo-500 bg-indigo-50/50",
];
const NAME_TONE = ["text-emerald-700", "text-sky-700", "text-violet-700", "text-orange-700", "text-indigo-700"];
const CURRENCIES: Array<[string, keyof BranchBalanceRow]> = [["TZS", "balance_tzs"], ["USD", "balance_usd"], ["ZMW", "balance_kwacha"]];

/**
 * Thosmamis BranchBalancesCard: the title and how many branches, then one
 * compact row per branch -- name on the left, TZS / USD / ZMW on the right --
 * and the totals across branches on one line beneath. Long lists scroll in
 * the card; a search box appears once there are many branches.
 */
export function BranchBalancesCard() {
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const loaded = usePermissions((s) => s.loaded);
  const [rows, setRows] = useState<BranchBalanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!loaded || !canViewAll) return;
    setLoading(true);
    api.get<BranchBalanceRow[]>("/api/v1/branches/balances-summary/")
      .then((r) => setRows(apiList(r.data)))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [loaded, canViewAll]);

  const totals = useMemo(() => CURRENCIES.map(([code, field]) => [code, rows.reduce((s, b) => s + Number(b[field] ?? 0), 0)] as const), [rows]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...rows].sort((a, b) => a.name.localeCompare(b.name)).filter((b) => !q || b.name.toLowerCase().includes(q));
  }, [rows, query]);

  if (!loaded || !canViewAll) return null;

  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink-900">Branch balances</h3>
        <div className="flex items-center gap-3">
          {rows.length > 6 && (
            <label className="relative block w-44">
              <span className="sr-only">Search branches</span>
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search branches…"
                className="h-8 w-full rounded-lg border border-ink-200 bg-ink-50 pl-8 pr-2 text-xs text-ink-800 outline-none focus:border-brand-500 focus:bg-white" />
            </label>
          )}
          <span className="text-xs text-ink-500">{loading ? "Loading…" : `${rows.length} branch${rows.length === 1 ? "" : "es"}`}</span>
        </div>
      </div>

      {loading ? (
        <div className="space-y-1.5">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-md bg-ink-100" />)}</div>
      ) : rows.length === 0 ? (
        <p className="text-xs text-ink-500">No branch balance data available.</p>
      ) : (
        <>
          <div className="max-h-80 space-y-1.5 overflow-y-auto pr-0.5">
            {visible.map((b, i) => (
              <Link key={b.id} href={`/branches/${b.id}`}
                className={`flex flex-col gap-1 rounded-md border-l-4 px-3 py-2 transition hover:shadow-sm md:flex-row md:items-center md:justify-between md:gap-3 ${ACCENTS[i % ACCENTS.length]}`}>
                <span className={`truncate text-sm font-semibold ${NAME_TONE[i % NAME_TONE.length]}`}>{b.name}</span>
                <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                  {CURRENCIES.map(([code, field]) => {
                    const v = Number(b[field] ?? 0);
                    return (
                      <span key={code} className="font-semibold uppercase tracking-wide text-ink-500">
                        {code}
                        <span className={`ml-1.5 text-sm font-bold normal-case tabular-nums ${v < 0 ? "text-error-600" : "text-ink-900"}`}>{formatAmount(v, code)}</span>
                      </span>
                    );
                  })}
                </span>
              </Link>
            ))}
            {visible.length === 0 && <p className="px-1 py-4 text-center text-xs text-ink-400">No branches match “{query}”.</p>}
          </div>
          {rows.length > 1 && (
            <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-ink-100 pt-2.5 text-xs text-ink-500">
              <span className="font-medium">All branches</span>
              <span className="flex flex-wrap gap-x-4">
                {totals.map(([code, v]) => (
                  <span key={code} className="font-semibold uppercase tracking-wide">
                    {code}<span className={`ml-1.5 font-bold normal-case tabular-nums ${v < 0 ? "text-error-600" : "text-ink-800"}`}>{formatAmount(v, code)}</span>
                  </span>
                ))}
              </span>
            </p>
          )}
        </>
      )}
    </Card>
  );
}
