"use client";
import { Fragment, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatBranchMoney } from "@/components/branches/types";

/** Per branch and currency, from /branch-transactions/balance-check/ (Thosmamis BranchBalanceCheck). */
export interface BalanceCheckRow {
  branch_id: string;
  branch_name: string;
  branch_active: boolean;
  currency: string;
  transactions: number;
  opening_balance: string;
  opening_assumed: boolean;
  money_in: string;
  money_out: string;
  outside_till: string;
  net_movement: string;
  expected_current_balance: string;
  current_balance: string;
  difference: string;
  is_balanced: boolean;
  break_count: number;
  breaks: { kind: "gap" | "row_mismatch"; transaction_id: string; transaction_type: string; at: string; gap: string }[];
}

const n = (v: string | null | undefined) => Number(v ?? 0) || 0;
const plain = (v: number, c: string) => formatBranchMoney(v, c).replace(`${c} `, "");

export function statusOf(r: BalanceCheckRow) {
  const diff = n(r.difference);
  if (Math.abs(diff) >= 0.005) return { tone: "bad" as const, text: `Off by ${diff > 0 ? "+" : "−"}${plain(Math.abs(diff), r.currency)}` };
  if (r.break_count > 0) return { tone: "warn" as const, text: `Adds up · ${r.break_count} record${r.break_count === 1 ? "" : "s"} to review` };
  return { tone: "good" as const, text: "Balanced" };
}

export const TONE = { good: "text-success-700", warn: "text-warning-700", bad: "text-error-600", muted: "text-ink-400" } as const;

/** Loads the check for the branch/currency in view. */
export function useBalanceCheck(enabled: boolean, branchId: string, currency: string) {
  const [rows, setRows] = useState<BalanceCheckRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    setLoading(true); setError(null);
    api.get<{ results: BalanceCheckRow[] }>("/api/v1/branch-transactions/balance-check/", {
      params: { branch: branchId || undefined, currency: currency || undefined },
    })
      .then((r) => setRows(r.data.results))
      .catch(() => setError("Couldn't run the balance check."))
      .finally(() => setLoading(false));
  }, [enabled, branchId, currency]);
  return { rows, error, loading };
}

export function overallStatus(rows: BalanceCheckRow[] | null) {
  if (!rows || rows.length === 0) return null;
  if (rows.some((r) => statusOf(r).tone === "bad")) return { tone: "bad" as const, text: rows.length > 1 ? "Some branches don’t add up" : "Balance mismatch" };
  if (rows.some((r) => statusOf(r).tone === "warn")) return { tone: "warn" as const, text: "Adds up · some records to review" };
  return { tone: "good" as const, text: "Balanced" };
}

const th = "px-4 py-2 text-xs font-medium text-ink-500";
const td = "px-4 py-1.5 text-sm tabular-nums";

/** Opening, in, out, expected and actual per branch, with a check column and an All-branches total per currency. */
export function BalanceCheckTable({ rows, currencies }: { rows: BalanceCheckRow[]; currencies: string[] }) {
  const multi = new Set(rows.map((r) => r.branch_id)).size > 1;
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-ink-100 text-left">
            {multi && <th className={th}>Branch</th>}
            <th className={th}>Currency</th>
            <th className={`${th} text-right`} title="What the branch held before its first recorded transaction.">Opening</th>
            <th className={`${th} text-right`}>Money in</th>
            <th className={`${th} text-right`}>Money out</th>
            <th className={`${th} text-right`} title="Opening + money in − money out.">Expected now</th>
            <th className={`${th} text-right`}>Balance now</th>
            <th className={th}>Check</th>
          </tr>
        </thead>
        <tbody>
          {currencies.map((c) => {
            const group = rows.filter((r) => r.currency === c);
            if (group.length === 0) return null;
            const sum = (k: keyof BalanceCheckRow) => group.reduce((s, r) => s + n(r[k] as string), 0);
            const totalDiff = sum("current_balance") - sum("expected_current_balance");
            return (
              <Fragment key={c}>
                {group.map((r) => {
                  const st = statusOf(r);
                  return (
                    <tr key={`${c}-${r.branch_id}`} className="border-b border-ink-50">
                      {multi && <td className={`${td} text-ink-800`}>{r.branch_name}{!r.branch_active && <span className="ml-1 text-xs text-ink-400">(inactive)</span>}</td>}
                      <td className={`${td} text-xs font-semibold text-ink-700`}>{c}</td>
                      <td className={`${td} text-right text-ink-500`} title={r.opening_assumed ? "No balance history — checked as if the branch started at zero" : undefined}>
                        {plain(n(r.opening_balance), c)}{r.opening_assumed && <span className="text-ink-400">*</span>}
                      </td>
                      <td className={`${td} text-right text-success-600`}>+{plain(n(r.money_in), c)}</td>
                      <td className={`${td} text-right text-error-600`}>−{plain(n(r.money_out), c)}</td>
                      <td className={`${td} text-right text-ink-700`}>{plain(n(r.expected_current_balance), c)}</td>
                      <td className={`${td} text-right font-semibold text-ink-900`}>{plain(n(r.current_balance), c)}</td>
                      <td className={`${td} whitespace-nowrap text-xs font-medium ${TONE[st.tone]}`}
                        title={r.breaks.map((b) => `${b.kind === "gap" ? "Gap before" : "Wrong snapshot on"} a ${b.transaction_type.replace(/_/g, " ")} (${new Date(b.at).toLocaleString("en-GB")}): ${b.gap}`).join("\n") || undefined}>
                        {st.text}
                      </td>
                    </tr>
                  );
                })}
                {multi && group.length > 1 && (
                  <tr className="border-b border-ink-200 bg-ink-50 font-semibold">
                    <td className={td}>All branches</td>
                    <td className={`${td} text-xs`}>{c}</td>
                    <td className={`${td} text-right`}>{plain(sum("opening_balance"), c)}</td>
                    <td className={`${td} text-right`}>+{plain(sum("money_in"), c)}</td>
                    <td className={`${td} text-right`}>−{plain(sum("money_out"), c)}</td>
                    <td className={`${td} text-right`}>{plain(sum("expected_current_balance"), c)}</td>
                    <td className={`${td} text-right`}>{plain(sum("current_balance"), c)}</td>
                    <td className={`${td} text-xs ${Math.abs(totalDiff) < 0.005 ? TONE.good : TONE.bad}`}>
                      {Math.abs(totalDiff) < 0.005 ? "Balanced" : `Off by ${totalDiff > 0 ? "+" : "−"}${plain(Math.abs(totalDiff), c)}`}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
