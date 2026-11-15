"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import {
  formatBranchMoney, formatDay, methodLabel, transactionMeta, transactionStatus,
  type BranchTransaction, type BranchTransactionDetail,
} from "@/components/branches/types";
import { MethodTag, StatusTag } from "@/components/branches/tags";

function dayAndTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : `${formatDay(iso)}, ${d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
}

const PAY_STATUS: Record<string, string> = { paid: "Paid", partially_paid: "Partly paid", not_paid: "Not paid" };

/**
 * One branch transaction, laid out like Thosmamis's details window: the
 * amount and where it stands at the top, the balance before and after as
 * two cards, then who, how and when, and — for a payment — the request it
 * paid, with a link to it.
 *
 * Opens on the row already loaded and fills in the paid request when the
 * full record arrives, so the window never opens empty.
 */
export function BranchTransactionDetailsModal({
  transaction, onClose, canDecide, onApprove, onReject,
}: {
  transaction: BranchTransaction | null;
  onClose: () => void;
  canDecide: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const [detail, setDetail] = useState<BranchTransactionDetail | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);

  useEffect(() => {
    if (!transaction) { setDetail(null); return; }
    let live = true;
    setLoadingSource(true);
    api.get(`/api/v1/branch-transactions/${transaction.id}/`)
      .then((r) => { if (live) setDetail(r.data); })
      .catch(() => { if (live) setDetail(null); })
      .finally(() => { if (live) setLoadingSource(false); });
    return () => { live = false; };
  }, [transaction]);

  const t = detail ?? transaction;
  if (!t) return <Modal open={false} onClose={onClose} title="Transaction details">{null}</Modal>;
  const meta = transactionMeta(t.transaction_type);
  const status = transactionStatus(t);
  const source = detail?.source ?? null;
  const fee = Number(detail?.fee_amount ?? 0);

  return (
    <Modal open onClose={onClose} title="Transaction details" size="lg"
      subtitle={`${meta.label}${t.branch_name ? ` · ${t.branch_name}` : ""}`}>
      <div className="space-y-5 text-sm">
        {/* The figure and where it stands. */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-ink-500">Amount</div>
            <div className="text-2xl font-bold tabular-nums text-ink-900">{formatBranchMoney(t.amount, t.currency)}</div>
            {fee > 0 && detail?.principal_amount && (
              <div className="text-xs text-ink-500">
                {formatBranchMoney(detail.principal_amount, t.currency)} paid + {formatBranchMoney(fee, t.currency)} charges
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <MethodTag method={t.payment_method} />
            <StatusTag status={status} />
          </div>
        </div>

        {/* Balance before and after, as Thosmamis shows them. */}
        <div className="grid grid-cols-2 gap-3">
          <BalanceCard label="Balance before" value={t.balance_before} currency={t.currency} />
          <BalanceCard label="Balance after" value={t.balance_after} currency={t.currency} />
        </div>
        {t.balance_after == null && t.status === "Active" && (
          <p className="-mt-2 text-xs text-ink-500">Paid by {methodLabel(t.payment_method).toLowerCase()}, outside the branch balance.</p>
        )}
        {t.balance_after == null && t.status === "Pending" && (
          <p className="-mt-2 text-xs text-ink-500">The balance changes once this is approved.</p>
        )}

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          <Field label="Type">{meta.label}</Field>
          <Field label="Branch">
            {t.branch_name ? <Link href={`/branches/${t.branch}`} className="text-brand-600 hover:text-brand-700">{t.branch_name}</Link> : "—"}
          </Field>
          {t.destination_branch_name && (
            <Field label="To branch">
              <Link href={`/branches/${t.destination_branch}`} className="text-brand-600 hover:text-brand-700">{t.destination_branch_name}</Link>
            </Field>
          )}
          <Field label="Method">{methodLabel(t.payment_method)}</Field>
          <Field label="Processed by">{t.created_by_name || "System"}</Field>
          {t.decided_by_name && <Field label={t.status === "Canceled" ? "Rejected by" : "Approved by"}>{t.decided_by_name}</Field>}
          <Field label="Date">{dayAndTime(t.created_at)}</Field>
        </dl>

        {t.description && (
          <div>
            <div className="mb-1.5 text-xs font-medium text-ink-500">Description</div>
            <p className="whitespace-pre-wrap rounded-lg border border-ink-100 bg-ink-50 p-3 text-ink-800">{t.description}</p>
          </div>
        )}

        {/* What it paid for. */}
        {source?.kind === "cashrequest" ? (
          <div className="border-t border-ink-100 pt-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-ink-900">Paid request</h3>
              <Link href={`/cash/${source.id}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Open request →</Link>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              <Field label="Request number"><span className="tabular-nums">{source.title}</span></Field>
              <Field label="Category">{source.category || "—"}</Field>
              <Field label="Approved amount">{formatBranchMoney(source.amount_approved ?? 0, source.currency ?? t.currency)}</Field>
              <Field label="Paid so far">
                {formatBranchMoney(source.amount_paid ?? 0, source.currency ?? t.currency)}
                {source.payment_status && <span className="ml-1.5 text-xs font-normal text-ink-500">({PAY_STATUS[source.payment_status] ?? source.payment_status})</span>}
              </Field>
              <Field label="Requested by">{source.requested_by || "—"}</Field>
              <Field label="Approved by">
                {source.approved_by || "—"}
                {source.approved_at && <span className="block text-xs font-normal text-ink-500">{dayAndTime(source.approved_at)}</span>}
              </Field>
            </dl>
            {source.description && <p className="mt-3 whitespace-pre-wrap text-ink-700">{source.description}</p>}
          </div>
        ) : source ? (
          <div className="border-t border-ink-100 pt-4">
            <h3 className="mb-1 text-sm font-semibold text-ink-900">Paid for</h3>
            <p className="text-ink-700">{source.label}: {source.title}</p>
          </div>
        ) : loadingSource && ["expense", "external_payment", "reversal"].includes(t.transaction_type) ? (
          <p className="border-t border-ink-100 pt-4 text-xs text-ink-400">Loading the paid request…</p>
        ) : null}

        {canDecide && (
          <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
            <Button variant="danger" onClick={onReject}>Reject</Button>
            <Button onClick={onApprove}>Approve</Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function BalanceCard({ label, value, currency }: { label: string; value: string | null; currency: string }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-3">
      <div className="text-xs font-medium text-ink-500">{label}</div>
      <div className={`mt-1 text-base font-semibold tabular-nums ${value == null ? "text-ink-400" : "text-ink-900"}`}>
        {value == null ? "—" : formatBranchMoney(value, currency)}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink-900">{children}</dd>
    </div>
  );
}
