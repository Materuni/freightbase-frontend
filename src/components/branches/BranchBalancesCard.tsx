"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { isWorkspaceNotReadyError, useWorkspaceReady } from "@/lib/workspaceStatus";
import { Card } from "@/components/primitives";
import { type BranchBalanceRow } from "@/components/branches/types";

const ACCENTS = [
  { bar: "border-l-emerald-500 bg-emerald-50/50", name: "text-emerald-700" },
  { bar: "border-l-brand-500 bg-brand-50/50", name: "text-brand-700" },
  { bar: "border-l-navy-500 bg-indigo-50/50", name: "text-navy-700" },
  { bar: "border-l-accent-500 bg-accent-50/40", name: "text-accent-700" },
  { bar: "border-l-amber-500 bg-amber-50/50", name: "text-amber-800" },
];

function formatAmount(v: string | number | undefined, code: string) {
  const n = Number(v ?? 0);
  if (code === "USD") {
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

/** One branch per row: name on the left, all currencies on one line far right. */
export function BranchBalancesCard() {
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const loaded = usePermissions((s) => s.loaded);
  const workspaceReady = useWorkspaceReady();
  const [rows, setRows] = useState<BranchBalanceRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loaded || !canViewAll || !workspaceReady) return;
    setLoading(true);
    api.get<BranchBalanceRow[]>("/api/v1/branches/balances-summary/")
      .then((r) => setRows(r.data))
      .catch((e) => { if (!isWorkspaceNotReadyError(e)) setRows([]); })
      .finally(() => setLoading(false));
  }, [loaded, canViewAll, workspaceReady]);

  if (!loaded || !canViewAll) return null;

  return (
    <Card className="p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-base font-semibold text-ink-900">Branch balances</h3>
        {!loading && (
          <span className="text-xs text-ink-400">
            {rows.length} branch{rows.length !== 1 ? "es" : ""}
          </span>
        )}
      </div>

      {loading && (
        <div className="space-y-1.5">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-ink-100" />
          ))}
        </div>
      )}

      {!loading && rows.length === 0 && (
        <p className="text-xs text-ink-500">No branch balance data available.</p>
      )}

      {!loading && rows.length > 0 && (
        <div className="space-y-1.5">
          {rows.map((b, i) => {
            const accent = ACCENTS[i % ACCENTS.length];
            return (
              <div
                key={b.id}
                className={`rounded-lg border-l-4 px-2.5 py-2 transition-shadow hover:shadow-sm ${accent.bar}`}
              >
                <div className="flex items-center justify-between gap-4">
                  <h4 className={`min-w-0 shrink truncate text-sm font-semibold ${accent.name}`}>
                    {b.name}
                  </h4>
                  <div className="flex shrink-0 items-center gap-x-4 text-xs">
                    <p className="whitespace-nowrap">
                      <span className="font-semibold uppercase tracking-wide text-ink-400">TZS</span>
                      <span className="ml-1.5 text-sm font-bold tabular-nums text-ink-900">
                        {formatAmount(b.balance_tzs, "TZS")}
                      </span>
                    </p>
                    <p className="whitespace-nowrap">
                      <span className="font-semibold uppercase tracking-wide text-ink-400">USD</span>
                      <span className="ml-1.5 text-sm font-bold tabular-nums text-ink-900">
                        {formatAmount(b.balance_usd, "USD")}
                      </span>
                    </p>
                    <p className="whitespace-nowrap">
                      <span className="font-semibold uppercase tracking-wide text-ink-400">ZMW</span>
                      <span className="ml-1.5 text-sm font-bold tabular-nums text-ink-900">
                        {formatAmount(b.balance_kwacha, "ZMW")}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
