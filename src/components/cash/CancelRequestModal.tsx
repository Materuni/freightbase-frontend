"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import type { CashRequest } from "@/components/cash/types";
import { formatCashCategoryLabel } from "@/lib/textFormatting";

export function CancelRequestModal({
  open,
  onClose,
  request,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setConfirmOpen(false);
      setError(null);
    }
  }, [open]);

  if (!request) return null;

  function closeAll() {
    setConfirmOpen(false);
    onClose();
  }

  async function submitCancel() {
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/withdraw/`, { reason });
      setConfirmOpen(false);
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't cancel this request.");
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal open={open && !confirmOpen} onClose={closeAll} title="Cancel request"
        subtitle={`${request.request_number} — withdraw this request before it is approved.`} tone="danger">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
          className="space-y-4"
        >
          <p className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">
            This cancels your request before it is approved. You can submit a new one later if needed.
          </p>
          <TextArea label="Reason (optional)" placeholder="Why are you cancelling this request?" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={closeAll}>Back</Button>
            <Button type="submit" variant="danger">Review cancellation</Button>
          </ModalActions>
        </form>
      </Modal>

      <ConfirmModal
        open={open && confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitCancel}
        title="Confirm cancellation"
        subtitle={request.request_number}
        question="Cancel this request and remove it from the approval queue?"
        confirmLabel="Cancel request"
        variant="danger"
        loading={saving}
      >
        <p>{formatCashCategoryLabel(request.category_name) || request.request_number} will be withdrawn. You can submit a new request later if needed.</p>
        {reason && <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-ink-700">{reason}</p>}
        {error && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-error-700">{error}</p>}
      </ConfirmModal>
    </>
  );
}
