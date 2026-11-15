"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Badge, TableSkeletonRows } from "@/components/primitives";
import { errText, money } from "@/components/finance/formatters";
import { formatDisplayLabel } from "@/lib/textFormatting";
import type { Loan } from "@/components/finance/types";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

export default function MyLoansPage() {
  const [items, setItems] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get("/api/v1/loans/mine/")
      .then((r) => setItems(apiList(r.data)))
      .catch((e) => setError(errText(e, "Could not load loans.")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <Link href="/account" className="inline-block text-sm font-semibold text-brand-600">← Account</Link>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-hidden p-0">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>My loans</h1>
            <p className={LIST_CARD_SUBTITLE}>Loans you requested. Approval is guarantor → HOD → accountant → management.</p>
          </div>
          <Link href="/account/loans/new"><Button type="button">Request loan</Button></Link>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Guarantor</th>
              <th className="px-4 py-3">Chain</th>
              <th className="px-4 py-3">Repayment</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={5} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{row.guarantor_name || "—"}</td>
                <td className="px-4 py-3 text-xs">
                  G {formatDisplayLabel(row.guarantor_approval_status)} · H {formatDisplayLabel(row.hod_approval_status)} · A {formatDisplayLabel(row.accountant_approval_status)} · M {formatDisplayLabel(row.final_approval_status)}
                </td>
                <td className="px-4 py-3"><Badge value={row.repayment_status} /></td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/account/loans/${row.id}`} className="text-xs font-semibold text-brand-600">View</Link>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-400">You have no loans.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
}
