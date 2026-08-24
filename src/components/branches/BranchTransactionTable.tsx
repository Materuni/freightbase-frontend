"use client";
import { useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { BranchApprovalModal } from "@/components/branches/BranchApprovalModal";
import { formatBranchMoney, isPendingApproval, type BranchTransaction } from "@/components/branches/types";
import { usePermissions } from "@/lib/permissions";

const money = (v: string | null | undefined) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export function BranchTransactionTable({
  items,
  loading,
  branchNames,
  showBranchColumn = false,
  exportCsv,
  exporting,
  emptyMessage = "No transactions yet.",
  onRefresh,
  toolbar,
  footer,
}: {
  items: BranchTransaction[];
  loading?: boolean;
  branchNames?: Record<string, string>;
  showBranchColumn?: boolean;
  exportCsv?: () => void;
  exporting?: boolean;
  emptyMessage?: string;
  onRefresh?: () => void;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const isHeadOfFinance = usePermissions((s) => s.isHeadOfFinance);
  const [detail, setDetail] = useState<BranchTransaction | null>(null);
  const [approval, setApproval] = useState<{ txn: BranchTransaction; mode: "approve" | "reject" } | null>(null);

  return (
    <>
      <Card className="overflow-hidden">
        {toolbar}
        {!toolbar && (exportCsv || showBranchColumn) && (
          <div className="flex items-center justify-between border-b border-ink-100 p-4">
            <h3 className="font-semibold text-ink-900">Transactions</h3>
            {exportCsv && (
              <Button variant="ghost" onClick={exportCsv} disabled={exporting || items.length === 0}>
                {exporting ? "Exporting…" : "Export CSV"}
              </Button>
            )}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Type</th>
                {showBranchColumn && <th className="px-5 py-3">Branch</th>}
                <th className="px-5 py-3">Currency</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Balance after</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={showBranchColumn ? 8 : 7} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && items.length === 0 && (
                <tr><td colSpan={showBranchColumn ? 8 : 7} className="px-5 py-10 text-center text-ink-400">{emptyMessage}</td></tr>
              )}
              {items.map((t) => {
                const canDecide = isHeadOfFinance && isPendingApproval(t);
                return (
                  <tr key={t.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="px-5 py-3 capitalize text-ink-700">{t.transaction_type.replace(/_/g, " ")}</td>
                    {showBranchColumn && (
                      <td className="px-5 py-3">
                        {branchNames?.[t.branch] ? (
                          <Link href={`/branches/${t.branch}`} className="font-medium text-brand-600 hover:text-brand-700">{branchNames[t.branch]}</Link>
                        ) : "—"}
                      </td>
                    )}
                    <td className="px-5 py-3 text-ink-700">{t.currency}</td>
                    <td className="px-5 py-3 font-medium text-ink-800">{money(t.amount)}</td>
                    <td className="px-5 py-3"><Badge value={t.current_status || t.status} /></td>
                    <td className="px-5 py-3 text-ink-700">{t.balance_after != null ? money(t.balance_after) : "—"}</td>
                    <td className="px-5 py-3 font-medium tabular-nums text-ink-800">{new Date(t.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <RowActionButton tone="ink" onClick={() => setDetail(t)}>View</RowActionButton>
                        {canDecide && (
                          <>
                            <RowActionButton onClick={() => setApproval({ txn: t, mode: "approve" })}>Approve</RowActionButton>
                            <RowActionButton tone="error" onClick={() => setApproval({ txn: t, mode: "reject" })}>Reject</RowActionButton>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {footer}
      </Card>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Transaction details" size="md"
        subtitle={detail ? `${detail.transaction_type.replace(/_/g, " ")} · ${formatBranchMoney(detail.amount, detail.currency)}` : undefined}>
        {detail && (
          <div className="space-y-3 text-sm">
            <DetailRow label="Type" value={detail.transaction_type.replace(/_/g, " ")} />
            <DetailRow label="Amount" value={formatBranchMoney(detail.amount, detail.currency)} />
            <DetailRow label="Status" value={detail.current_status || detail.status} />
            {detail.balance_before != null && <DetailRow label="Balance before" value={money(detail.balance_before)} />}
            {detail.balance_after != null && <DetailRow label="Balance after" value={money(detail.balance_after)} />}
            {detail.description && <DetailRow label="Description" value={detail.description} />}
            <DetailRow label="Created" value={new Date(detail.created_at).toLocaleString()} />
            {isHeadOfFinance && isPendingApproval(detail) && (
              <div className="flex gap-2 border-t border-ink-100 pt-4">
                <Button onClick={() => { setApproval({ txn: detail, mode: "approve" }); setDetail(null); }}>Approve</Button>
                <Button variant="ghost" onClick={() => { setApproval({ txn: detail, mode: "reject" }); setDetail(null); }}>Reject</Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <BranchApprovalModal
        open={!!approval}
        onClose={() => setApproval(null)}
        transaction={approval?.txn ?? null}
        mode={approval?.mode ?? "approve"}
        onDone={() => onRefresh?.()}
      />
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-ink-100 py-2 last:border-0">
      <span className="text-ink-500">{label}</span>
      <span className="max-w-[60%] text-right font-medium text-ink-800 whitespace-pre-wrap">{value}</span>
    </div>
  );
}
