"use client";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, SummaryItem } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { money } from "./money";
import { formatAmountForAPI, formatAmountForDisplay, maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import { nextRequiredLevel, type CashRequest } from "./types";
import { formatCashCategoryLabel } from "@/lib/textFormatting";

/**
 * Approve/reject a cash request — amount and notes on one screen, with
 * Approve and Reject as the footer actions (no extra “review” click).
 */
export function ApprovalModal({
  open, onClose, request, onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && request) {
      setDecision("approve");
      setAmount(formatAmountForDisplay(request.amount_requested, request.currency));
      setNotes("");
      setConfirmOpen(false);
      setError(null);
    }
  }, [open, request]);

  if (!request) return null;

  const lastLevel = nextRequiredLevel(request) === request.required_approval_levels;
  const parsedAmount = parseAmountFromDisplay(amount);
  const approvingLess = Number(parsedAmount) > 0 && Number(parsedAmount) < Number(request.amount_requested);

  function closeAll() {
    setConfirmOpen(false);
    onClose();
  }

  function openConfirm(next: "approve" | "reject") {
    setError(null);
    if (next === "approve") {
      const n = Number(parseAmountFromDisplay(amount));
      if (!Number.isFinite(n) || n <= 0) {
        setError("Enter an amount to approve.");
        return;
      }
      if (n > Number(request!.amount_requested)) {
        setError(`Amount cannot exceed ${money(request!.amount_requested, request!.currency)}.`);
        return;
      }
    }
    setDecision(next);
    setConfirmOpen(true);
  }

  async function submitDecision() {
    setSaving(true);
    setError(null);
    try {
      if (decision === "approve") {
        await api.post(`/api/v1/cash-requests/${request!.id}/approve/`, { amount_approved: formatAmountForAPI(amount), notes });
      } else {
        await api.post(`/api/v1/cash-requests/${request!.id}/reject/`, { notes });
      }
      setConfirmOpen(false);
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't record this decision.");
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal open={open && !confirmOpen} onClose={closeAll} title="Approve request"
        subtitle="Review the summary, then approve or reject. Change the amount only if you are approving less.">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-ink-50 p-4">
            <SummaryItem label="Request">{request.request_number}</SummaryItem>
            <SummaryItem label="Requested">{money(request.amount_requested, request.currency)}</SummaryItem>
            <SummaryItem label="Requested by">{request.requested_by_name}</SummaryItem>
            <SummaryItem label="Category">{formatCashCategoryLabel(request.category_name) || "—"}</SummaryItem>
          </div>

          <TextArea
            label="Notes (optional)"
            placeholder="Add a note for the requester (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            hint="Saved with your decision. For a rejection this is the reason the requester sees."
          />

          <Field
            label="Approved amount"
            placeholder="0.00"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(maskAmountInput(e.target.value, request.currency))}
            hint={`Defaults to the requested ${money(request.amount_requested, request.currency)}.`}
          />

          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

          <ModalActions>
            <Button type="button" variant="ghost" onClick={closeAll}>Cancel</Button>
            <Button type="button" variant="danger" onClick={() => openConfirm("reject")}>Reject</Button>
            <Button type="button" onClick={() => openConfirm("approve")}>Approve</Button>
          </ModalActions>
        </div>
      </Modal>

      <ConfirmModal
        open={open && confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitDecision}
        title={decision === "reject" ? "Reject request" : "Approve request"}
        subtitle={decision === "reject"
          ? `${request.request_number} will not proceed to payment.`
          : lastLevel
            ? `${request.request_number} will be ready for payment.`
            : `${request.request_number} will move to the next approver.`}
        question={decision === "reject"
          ? "Reject this request? The requester will be notified and it will not proceed to payment."
          : lastLevel
            ? "Record this approval? Cashiers can then pay the approved amount."
            : "Record this approval? The next approver will see it in their queue."}
        confirmLabel={decision === "reject" ? "Reject request" : "Approve request"}
        variant={decision === "reject" ? "danger" : "primary"}
        loading={saving}
      >
        <dl className="overflow-hidden rounded-lg border border-ink-200 bg-ink-50/80 text-sm">
          <ConfirmRow label="Request">{request.request_number}</ConfirmRow>
          <ConfirmRow label="Category">{formatCashCategoryLabel(request.category_name) || "—"}</ConfirmRow>
          <ConfirmRow label="Requested by">{request.requested_by_name}</ConfirmRow>
          <ConfirmRow label="Requested">{money(request.amount_requested, request.currency)}</ConfirmRow>
          {decision === "approve" && (
            <ConfirmRow label="Approving">
              <span className="font-semibold text-ink-900">{money(parsedAmount || 0, request.currency)}</span>
              {approvingLess && (
                <span className="ml-1.5 text-xs font-medium text-warning-700">less than requested</span>
              )}
            </ConfirmRow>
          )}
          {notes.trim() ? <ConfirmRow label="Notes">{notes.trim()}</ConfirmRow> : null}
        </dl>
      </ConfirmModal>
    </>
  );
}

function ConfirmRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-ink-200/80 px-3.5 py-2 last:border-0">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink-800">{children}</dd>
    </div>
  );
}
