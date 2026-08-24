"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/primitives";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import type { CashRequest } from "@/components/cash/types";
import { formatClearanceMoney, formatClearanceDate, titleCase } from "./format";
import { formatCashCategoryLabel } from "@/lib/textFormatting";

const PAYMENT_STYLES: Record<string, string> = {
  paid: "bg-success-50 text-success-700",
  partially_paid: "bg-warning-50 text-warning-700",
  not_paid: "bg-ink-100 text-ink-600",
};
const APPROVAL_STYLES: Record<string, string> = {
  pending: "bg-warning-50 text-warning-700",
  approved: "bg-success-50 text-success-700",
  rejected: "bg-error-50 text-error-700",
};

export function ClearanceExpensesSection({ fileId }: { fileId: string }) {
  const [items, setItems] = useState<CashRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAllListItems<CashRequest>(`/api/v1/cash-requests/?clearance_file=${fileId}`)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [fileId]);

  const paidTotals = useMemo(() => {
    const m = new Map<string, number>();
    for (const cr of items) {
      const pay = (cr.payment_status || "").toLowerCase();
      if (pay !== "paid" && pay !== "partially_paid") continue;
      const cur = cr.currency || "TZS";
      const amt = parseFloat(cr.amount_paid || cr.amount_requested || "0");
      if (!Number.isFinite(amt)) continue;
      m.set(cur, (m.get(cur) ?? 0) + amt);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-ink-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Expenses & financials</h2>
          <p className="text-sm text-ink-500">Track cash requests and disbursements linked to this clearance file.</p>
        </div>
        <Link href={`/cash/create?type=clearance&clearance_file=${fileId}`}>
          <Button>Raise cash request</Button>
        </Link>
      </div>
      <div className="p-6">
        {loading ? (
          <p className="text-sm text-ink-400">Loading cash requests…</p>
        ) : items.length === 0 ? (
          <div className="rounded-md border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
            No cash requests or expenses have been linked to this file yet.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">User created</th>
                    <th className="px-4 py-3">Payment status</th>
                    <th className="px-4 py-3">Current approval</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((cr) => {
                    const category = formatCashCategoryLabel(cr.category_name) || cr.request_number || "—";
                    return (
                      <tr key={cr.id} className="border-b border-ink-100 last:border-0">
                        <td className="px-4 py-3">
                          <Link href={`/cash/${cr.id}`} className="font-semibold text-brand-600 hover:text-brand-700" title={category}>
                            {category}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-ink-700">{cr.requested_by_name || cr.requested_by_email || "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${PAYMENT_STYLES[cr.payment_status] ?? "bg-ink-100 text-ink-600"}`}>
                            {titleCase(cr.payment_status.replace(/_/g, " "))}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${APPROVAL_STYLES[cr.approval_status] ?? "bg-ink-100 text-ink-600"}`}>
                            {titleCase(cr.approval_status)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-ink-900">
                          {cr.currency} {parseFloat(cr.amount_requested || "0").toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 font-medium tabular-nums text-ink-800">{formatClearanceDate(cr.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-right text-sm text-ink-600">
              <span className="font-semibold text-ink-500">Total paid amount: </span>
              <span className="font-medium tabular-nums text-ink-900">
                {paidTotals.length === 0
                  ? "—"
                  : paidTotals.map(([currency, total]) => formatClearanceMoney(total, currency)).join(" · ")}
              </span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
