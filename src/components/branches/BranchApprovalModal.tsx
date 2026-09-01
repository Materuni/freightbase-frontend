"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { Button, TextArea } from "@/components/primitives";
import { formatBranchMoney, parseApiError, type BranchTransaction } from "@/components/branches/types";

export function BranchApprovalModal({
  open,
  onClose,
  transaction,
  mode,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  transaction: BranchTransaction | null;
  mode: "approve" | "reject";
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!transaction) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/v1/branch-transactions/${transaction!.id}/${mode}/`, { reason });
      setReason("");
      onDone();
      onClose();
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "approve" ? "Approve transaction" : "Reject transaction"}
      subtitle={`${transaction.transaction_type.replace(/_/g, " ")} · ${formatBranchMoney(transaction.amount, transaction.currency)}`}
      tone={mode === "reject" ? "danger" : "default"}
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-600">
          {mode === "approve"
            ? "This will update branch balance(s) immediately once approved."
            : "The request will be marked rejected and balances will not change."}
        </p>
        <TextArea
          label={mode === "approve" ? "Approval note (optional)" : "Rejection reason (optional)"}
          placeholder={mode === "approve" ? "Add a note with your approval" : "Explain why this is being rejected"}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
        />
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <ModalQuestion tone={mode === "reject" ? "danger" : "default"}>
          {mode === "approve"
            ? "Approve this transaction and apply the balance change?"
            : "Reject this transaction? Balances will stay as they are."}
        </ModalQuestion>
        <ModalActions>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={mode === "reject" ? "danger" : "primary"} loading={busy}>
            {mode === "approve" ? "Approve" : "Reject"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
