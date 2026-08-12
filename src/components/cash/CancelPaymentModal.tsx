"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, TextArea } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { money } from "./money";
import type { CashRequest } from "./types";

/**
 * Reverses an already-paid request, crediting the branch back — the real
 * backend action (CashRequestViewSet.cancel) has no Thosmamis-UI reference
 * to port from (Thosmamis's own cancel view is what this was corrected
 * against, per the backend's design.md), so this modal is new, not a port.
 * Deliberately not a list-row action — reversing money that already moved
 * is a considered, one-record decision, not a bulk/quick one.
 */
export function CancelPaymentModal({
  open, onClose, request, onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (open) { setReason(""); setError(null); } }, [open]);

  if (!request) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/cancel/`, { reason });
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't cancel this payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Cancel payment" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">
          This reverses {money(request.amount_paid, request.currency)} already paid on {request.request_number} — the paying branch is credited back the full amount.
        </p>
        <TextArea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required autoFocus />
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
          <Button type="submit" variant="danger" loading={saving}>Cancel payment</Button>
        </div>
      </form>
    </Modal>
  );
}
