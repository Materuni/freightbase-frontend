"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, TextArea } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { money } from "./money";
import type { CashRequest } from "./types";

/**
 * Reverse a paid request (all tranches) or one disbursement tranche.
 * Per-tranche cancel matches Thosmamis POST .../cancel/ with transaction_id.
 */
export function CancelPaymentModal({
  open, onClose, request, onDone, transactionId, trancheAmount,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
  /** When set, reverse only this payment row instead of every payment. */
  transactionId?: string | null;
  trancheAmount?: string | number | null;
}) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const single = Boolean(transactionId);

  useEffect(() => { if (open) { setReason(""); setError(null); } }, [open]);

  if (!request) return null;

  const amountLabel = single
    ? money(trancheAmount ?? 0, request.currency)
    : money(request.amount_paid, request.currency);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/cancel/`, {
        reason,
        ...(transactionId ? { transaction_id: transactionId } : {}),
      });
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't cancel this payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={single ? "Cancel this payment" : "Cancel payment"} tone="danger"
      subtitle={single
        ? `${request.request_number} — reverse one disbursement tranche.`
        : `${request.request_number} — reverse money that has already been paid.`}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-600">
          {single
            ? `This reverses ${amountLabel} on ${request.request_number}. Cash/mobile amounts are credited back to the paying branch; the request's paid total is reduced by this tranche only.`
            : `This reverses ${amountLabel} already paid on ${request.request_number}. The paying branch is credited back the full amount.`}
        </p>
        <TextArea label="Reason" placeholder="Why is this payment being cancelled?" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required autoFocus />
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <ModalQuestion tone="danger">
          {single
            ? "Reverse only this disbursement? This credits the branch for this tranche and cannot be undone from here."
            : "Reverse this payment? This credits the branch and cannot be undone from here."}
        </ModalQuestion>
        <ModalActions>
          <Button type="button" variant="ghost" onClick={onClose}>Keep payment</Button>
          <Button type="submit" variant="danger" loading={saving}>
            {single ? "Cancel this payment" : "Cancel payment"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
