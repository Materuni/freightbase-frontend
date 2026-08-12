"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select, SummaryItem } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { IconShield } from "@/components/icons";
import { money } from "./money";
import { nextRequiredLevel, type CashRequest } from "./types";

/**
 * Approve/reject a cash request — one modal for both decisions (matching
 * Thosmamis's ApprovalModal pattern of a single "decision" field rather
 * than two separate dialogs), but calling Freightbase's real, level-aware
 * /approve/ and /reject/ actions rather than Thosmamis's single-field
 * approval_status write. See apps/cash/views/request.py on the backend —
 * both endpoints act on cr.next_required_level(), so a two-level config
 * needs this called once per level, in order.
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && request) {
      setDecision("approve");
      setAmount(request.amount_requested);
      setNotes("");
      setError(null);
    }
  }, [open, request]);

  if (!request) return null;
  const level = nextRequiredLevel(request);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (decision === "approve") {
        await api.post(`/api/v1/cash-requests/${request!.id}/approve/`, { amount_approved: amount, notes });
      } else {
        await api.post(`/api/v1/cash-requests/${request!.id}/reject/`, { notes });
      }
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't record this decision.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Request approval" icon={<IconShield className="h-4 w-4" />}
      subtitle={level && request.required_approval_levels > 1 ? `Deciding level ${level} of ${request.required_approval_levels}.` : undefined}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-ink-50 p-4">
          <SummaryItem label="Request">{request.request_number}</SummaryItem>
          <SummaryItem label="Requested amount">{money(request.amount_requested, request.currency)}</SummaryItem>
          <SummaryItem label="Requested by">{request.requested_by_username}</SummaryItem>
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
          <p className="text-sm text-ink-500">This rejects the request outright — the approved amount stays at 0 and the chain halts, regardless of how many approval levels remained.</p>
        )}

        <TextArea label={decision === "reject" ? "Reason (recommended)" : "Notes (optional)"} value={notes}
          onChange={(e) => setNotes(e.target.value)} rows={3} autoFocus={decision === "reject"} />

        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={decision === "reject" ? "danger" : "primary"} loading={saving}>
            {decision === "reject" ? "Reject request" : "Approve request"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
