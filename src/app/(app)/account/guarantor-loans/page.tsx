"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Badge, TextArea, TableSkeletonRows } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { errText, money } from "@/components/finance/formatters";
import type { Loan } from "@/components/finance/types";
import { ListCardHeader } from "@/components/ListCardHeader";

export default function GuarantorLoansPage() {
  const [items, setItems] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [act, setAct] = useState<{ loan: Loan; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.get("/api/v1/loans/as-guarantor/")
    .then((r) => setItems(apiList(r.data)))
    .catch((e) => setError(errText(e, "Could not load guarantor loans.")))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function decide() {
    if (!act) return;
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${act.loan.id}/approve/`, { level: "guarantor", action: act.action, comment });
      setAct(null); setComment("");
      load();
    } catch (e) { setError(errText(e, "Decision failed.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <Link href="/account" className="inline-block text-sm font-semibold text-brand-600">← Account</Link>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-hidden p-0">
        <ListCardHeader title="Guarantor loans" subtitle="Loans that named you as guarantor. Only you can act at this stage." />
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Your decision</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={4} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3"><Badge value={row.guarantor_approval_status} /></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Link href={`/account/loans/${row.id}?from=guarantor`} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold">View</Link>
                    {row.can_approve_at?.guarantor && (
                      <Button className="px-3 py-1.5 text-xs" onClick={() => setAct({ loan: row, action: "approve" })}>Approve</Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-400">No loans name you as guarantor.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>
      <ConfirmModal
        open={!!act}
        onClose={() => setAct(null)}
        onConfirm={decide}
        title={`${act?.action === "reject" ? "Reject" : "Approve"} as guarantor`}
        subtitle={act?.loan.employee_name}
        confirmLabel={act?.action === "reject" ? "Reject" : "Approve"}
        variant={act?.action === "reject" ? "danger" : "primary"}
        loading={busy}
      >
        <TextArea label="Comment" placeholder="Add a note with your decision (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
        {act?.action === "approve" && (
          <button type="button" className="mt-2 text-sm text-error-600" onClick={() => setAct(act ? { ...act, action: "reject" } : null)}>Reject instead</button>
        )}
      </ConfirmModal>
    </div>
  );
}
