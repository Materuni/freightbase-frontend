"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, Card, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { BranchApprovalModal } from "@/components/branches/BranchApprovalModal";
import {
  formatBranchMoney, formatDay, isPendingApproval, transactionMeta, transactionStatus, type BranchTransaction,
} from "@/components/branches/types";
import { usePermissions } from "@/lib/permissions";

/** Circle colour per type, as on Thosmamis: each kind of movement has its own. */
const CIRCLE: Record<string, string> = {
  deposit: "bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400",
  transfer_in: "bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",
  reversal: "bg-yellow-100 text-yellow-600 dark:bg-yellow-500/15 dark:text-yellow-400",
  expense: "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400",
  transfer_out: "bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
  external_payment: "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
};
const ARROW = { in: "M12 19V5m0 0-6 6m6-6 6 6", out: "M12 5v14m0 0-6-6m6 6 6-6", none: "M5 12h14" } as const;

/** Pending yellow, Approved green, Rejected red — small tinted tags, as on Thosmamis. */
const STATUS_TAG = {
  waiting: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  done: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  gone: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
} as const;

/** Day first, then the time: 13/11/2026, 12:53 PM. */
function dayAndTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${formatDay(iso)}, ${d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
}

/** The first cell of a transaction row: an arrow for which way the money
 * went, the type in bold, and the branch (or where a transfer is headed)
 * beneath — the same shape as the number-over-client cells elsewhere. */
function TypeCell({ txn, showBranch }: { txn: BranchTransaction; showBranch: boolean }) {
  const meta = transactionMeta(txn.transaction_type);
  const destination = txn.transaction_type === "transfer_out" && txn.destination_branch_name
    ? `to ${txn.destination_branch_name}` : "";
  const second = showBranch
    ? [txn.branch_name, destination].filter(Boolean).join(" · ")
    : destination || txn.description || "";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${CIRCLE[txn.transaction_type] ?? "bg-ink-100 text-ink-500"}`} aria-hidden>
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d={ARROW[meta.direction]} />
        </svg>
      </span>
      <div className="min-w-0 max-w-[220px]">
        <span className="block truncate text-sm font-semibold text-ink-900">{meta.label}</span>
        {second && (
          showBranch && txn.branch_name ? (
            <Link href={`/branches/${txn.branch}`} className="block truncate text-xs text-ink-500 hover:text-brand-600" title={second}>{second}</Link>
          ) : (
            <span className="block truncate text-xs text-ink-500" title={second}>{second}</span>
          )
        )}
      </div>
    </div>
  );
}

/** The amount in plain dark figures — the type's arrow already says which way
 * it went — with the currency in small grey before it. */
function Amount({ txn }: { txn: BranchTransaction }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className="mr-1 text-xs text-ink-400">{txn.currency}</span>
      <span className="font-medium text-ink-900">{formatBranchMoney(txn.amount, txn.currency).replace(`${txn.currency} `, "")}</span>
    </span>
  );
}

export function BranchTransactionTable({
  items,
  loading,
  showBranchColumn = false,
  title,
  exportCsv,
  exporting,
  emptyMessage = "No transactions yet.",
  onRefresh,
  toolbar,
  footer,
  headerAction,
}: {
  items: BranchTransaction[];
  loading?: boolean;
  /** Show which branch each row belongs to (lists that span branches). */
  showBranchColumn?: boolean;
  /** Card title when no toolbar is given. */
  title?: string;
  exportCsv?: () => void;
  exporting?: boolean;
  emptyMessage?: string;
  onRefresh?: () => void;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  const isHeadOfFinance = usePermissions((s) => s.isHeadOfFinance);
  const [detail, setDetail] = useState<BranchTransaction | null>(null);
  const [approval, setApproval] = useState<{ txn: BranchTransaction; mode: "approve" | "reject" } | null>(null);
  const columns = 7;

  return (
    <>
      <Card className="overflow-hidden">
        {toolbar}
        {!toolbar && (title || exportCsv || headerAction) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-ink-900">{title ?? "Transactions"}</h2>
            <div className="flex items-center gap-3">
              {headerAction}
              {exportCsv && (
                <Button variant="ghost" className="border border-ink-200" onClick={exportCsv} disabled={exporting || items.length === 0}>
                  {exporting ? "Exporting…" : "Export CSV"}
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-5 py-3">Type</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Balance after</th>
                <th className="whitespace-nowrap px-4 py-3">Processed by</th>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={columns} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && items.length === 0 && (
                <tr><td colSpan={columns} className="px-5 py-10 text-center text-ink-400">{emptyMessage}</td></tr>
              )}
              {!loading && items.map((t) => {
                const canDecide = isHeadOfFinance && isPendingApproval(t);
                const status = transactionStatus(t);
                return (
                  <tr key={t.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="px-5 py-3"><TypeCell txn={t} showBranch={showBranchColumn} /></td>
                    <td className="px-4 py-3 text-right"><Amount txn={t} /></td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-medium ${STATUS_TAG[status.tone]}`}>{status.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-600">
                      {t.balance_after != null ? formatBranchMoney(t.balance_after, t.currency) : "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-600">
                      <span className="block max-w-[140px] truncate text-ink-900" title={t.created_by_name ?? "System"}>{t.created_by_name || "System"}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-900">{dayAndTime(t.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {canDecide && (
                          <>
                            <RowActionButton onClick={() => setApproval({ txn: t, mode: "approve" })}>Approve</RowActionButton>
                            <RowActionButton tone="error" onClick={() => setApproval({ txn: t, mode: "reject" })}>Reject</RowActionButton>
                          </>
                        )}
                        <RowActionButton tone="ink" onClick={() => setDetail(t)}>View</RowActionButton>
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
        subtitle={detail ? `${transactionMeta(detail.transaction_type).label} · ${formatBranchMoney(detail.amount, detail.currency)}` : undefined}>
        {detail && (
          <div className="text-sm">
            <DetailRow label="Type" value={transactionMeta(detail.transaction_type).label} />
            <DetailRow label="Branch" value={detail.branch_name || "—"} />
            {detail.destination_branch_name && <DetailRow label="To branch" value={detail.destination_branch_name} />}
            <DetailRow label="Amount" value={formatBranchMoney(detail.amount, detail.currency)} />
            <DetailRow label="Status" value={transactionStatus(detail).label} />
            {detail.balance_before != null && <DetailRow label="Balance before" value={formatBranchMoney(detail.balance_before, detail.currency)} />}
            {detail.balance_after != null && <DetailRow label="Balance after" value={formatBranchMoney(detail.balance_after, detail.currency)} />}
            <DetailRow label="Processed by" value={detail.created_by_name || "System"} />
            {detail.decided_by_name && <DetailRow label="Decided by" value={detail.decided_by_name} />}
            {detail.description && <DetailRow label="Description" value={detail.description} />}
            <DetailRow label="Created" value={new Date(detail.created_at).toLocaleString("en-GB")} />
            {isHeadOfFinance && isPendingApproval(detail) && (
              <div className="mt-4 flex gap-2 border-t border-ink-100 pt-4">
                <Button onClick={() => { setApproval({ txn: detail, mode: "approve" }); setDetail(null); }}>Approve</Button>
                <Button variant="danger" onClick={() => { setApproval({ txn: detail, mode: "reject" }); setDetail(null); }}>Reject</Button>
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
    <div className="flex justify-between gap-4 border-b border-ink-100 py-2.5 last:border-0">
      <span className="text-ink-500">{label}</span>
      <span className="max-w-[60%] whitespace-pre-wrap text-right font-medium text-ink-800">{value}</span>
    </div>
  );
}
