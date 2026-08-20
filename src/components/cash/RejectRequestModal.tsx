"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, TextArea, SummaryItem } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { money } from "./money";
import type { CashRequest } from "./types";

/** Reject after full approval, before any payment (Thosmamis standalone reject). */
export function RejectRequestModal({
  open, onClose, request, onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (open) { setNotes(""); setError(null); } }, [open]);

  if (!request) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/reject/`, {
        notes: notes.trim() || "Request rejected by approver",
      });
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't reject this request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Reject request" tone="danger"
      subtitle={`${request.request_number} is approved but not yet paid.`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-ink-50 p-4 text-sm">
          <SummaryItem label="Request">{request.request_number}</SummaryItem>
          <SummaryItem label="Approved">{money(request.amount_approved, request.currency)}</SummaryItem>
        </div>
        <TextArea
          label="Reason (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Why is this request being rejected?"
          autoFocus
        />
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <ModalQuestion tone="danger">
          Reject this approved request before payment? The requester will be notified and it will no longer be payable.
        </ModalQuestion>
        <ModalActions>
          <Button type="button" variant="ghost" onClick={onClose}>Keep request</Button>
          <Button type="submit" variant="danger" loading={saving}>Reject request</Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
