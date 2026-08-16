"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select, SummaryItem } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { IconShield } from "@/components/icons";
import { money } from "./money";
import type { CashRequest } from "./types";

/**
 * Approve/reject a cash request — one modal for both decisions (matching
 * Thosmamis's ApprovalModal pattern of a single "decision" field rather
 * than two separate dialogs), but calling Freightbase's real, level-aware
 * /approve/ and /reject/ actions rather than Thosmamis's single-field
 * approval_status write.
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
      setAmount(request.amount_requested);
      setNotes("");
      setConfirmOpen(false);
      setError(null);
    }
  }, [open, request]);

  if (!request) return null;

  function closeAll() {
    setConfirmOpen(false);
    onClose();
  }

  function requestConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmOpen(true);
  }

  async function submitDecision() {
    setSaving(true);
    setError(null);
    try {
      if (decision === "approve") {
        await api.post(`/api/v1/cash-requests/${request!.id}/approve/`, { amount_approved: amount, notes });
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
      <Modal open={open && !confirmOpen} onClose={closeAll} title="Request approval" icon={<IconShield className="h-4 w-4" />}
        subtitle={request.request_number}>
        <form onSubmit={requestConfirm} className="space-y-5">
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-ink-50 p-4">
            <SummaryItem label="Request">{request.request_number}</SummaryItem>
            <SummaryItem label="Requested amount">{money(request.amount_requested, request.currency)}</SummaryItem>
            <SummaryItem label="Requested by">{request.requested_by_name}</SummaryItem>
            <SummaryItem label="Category">{request.category_name ?? "—"}</SummaryItem>
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setDecision("approve")}
              className={`flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
                decision === "approve" ? "border-success-500 bg-success-50 text-success-700" : "border-ink-200 text-ink-500 hover:bg-ink-50"}`}>
              Approve
            </button>
            <button type="button" onClick={() => setDecision("reject")}
              className={`flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
                decision === "reject" ? "border-error-500 bg-error-50 text-error-700" : "border-ink-200 text-ink-500 hover:bg-ink-50"}`}>
              Reject
            </button>
          </div>

          {decision === "approve" ? (
            <Field label={`Amount to approve (${request.currency})`} type="number" step="0.01" min="0" max={request.amount_requested}
              value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus
              hint={`Maximum: ${money(request.amount_requested, request.currency)}`} />
          ) : (
            <p className="text-sm text-ink-500">This rejects the request outright — the approved amount stays at 0 and the chain halts.</p>
          )}

          <TextArea label={decision === "reject" ? "Reason (recommended)" : "Notes (optional)"} value={notes}
            onChange={(e) => setNotes(e.target.value)} rows={3} autoFocus={decision === "reject"} />

          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={closeAll}>Cancel</Button>
            <Button type="submit" variant={decision === "reject" ? "danger" : "primary"}>
              {decision === "reject" ? "Review rejection" : "Review approval"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={open && confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitDecision}
        title={decision === "reject" ? "Confirm rejection" : "Confirm approval"}
        subtitle={request.request_number}
        confirmLabel={decision === "reject" ? "Reject request" : "Approve request"}
        variant={decision === "reject" ? "danger" : "primary"}
        loading={saving}
      >
        <div className="mb-4 space-y-3 text-sm text-ink-600">
          {decision === "approve" ? (
            <>
              <p>You are approving <span className="font-semibold text-ink-900">{money(amount, request.currency)}</span> for this request.</p>
              {notes && <p className="rounded-lg bg-ink-50 px-3 py-2 text-ink-700">{notes}</p>}
            </>
          ) : (
            <>
              <p className="rounded-lg bg-error-50 px-3 py-2 text-error-700">
                This permanently rejects {request.request_number}. The requester will need to submit a new request if needed.
              </p>
              {notes && <p className="rounded-lg bg-ink-50 px-3 py-2 text-ink-700">{notes}</p>}
            </>
          )}
        </div>
      </ConfirmModal>
    </>
  );
}
