"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Card, Badge, TableSkeletonRows } from "@/components/primitives";
import { errText, money } from "@/components/finance/formatters";
import type { Salary } from "@/components/finance/types";

interface Estimate {
  deductions?: string;
  base_salary?: string;
  estimated_net?: string;
}

export default function MySalariesPage() {
  const [items, setItems] = useState<Salary[]>([]);
  const [loading, setLoading] = useState(true);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get("/api/v1/salaries/mine/")
      .then((r) => setItems(apiList(r.data)))
      .catch((e) => setError(errText(e, "Could not load salaries.")))
      .finally(() => setLoading(false));
    api.get("/api/v1/salaries/my-deduction-estimate/")
      .then((r) => setEstimate(r.data))
      .catch(() => setEstimate(null));
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <Link href="/account" className="text-sm font-semibold text-brand-600">← Account</Link>
        <h1 className="mt-2 text-2xl font-bold">My salaries</h1>
        <p className="text-sm text-ink-500">Your payroll history and a live deduction estimate for this month.</p>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-ink-400">Estimated deductions</div>
          <div className="text-lg font-semibold">{estimate?.deductions != null ? money(estimate.deductions) : "—"}</div>
        </div>
        <div>
          <div className="text-xs text-ink-400">Base (from profile)</div>
          <div className="text-lg font-semibold">{estimate?.base_salary != null ? money(estimate.base_salary) : "—"}</div>
        </div>
        <div>
          <div className="text-xs text-ink-400">Estimated net</div>
          <div className="text-lg font-semibold">{estimate?.estimated_net != null ? money(estimate.estimated_net) : "—"}</div>
        </div>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Net</th>
              <th className="px-4 py-3">Approval</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={5} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3">{row.month_display} {row.year}</td>
                <td className="px-4 py-3">{money(row.total_amount, row.currency)}</td>
                <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/finance/salaries/${row.id}`} className="text-xs font-semibold text-brand-600">View</Link>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-400">No salary records yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
