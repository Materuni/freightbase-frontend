"use client";
import type { ReactNode } from "react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/primitives";

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  subtitle,
  confirmLabel = "Confirm",
  cancelLabel = "Back",
  variant = "primary",
  loading = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  subtitle?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} size="sm">
      {children}
      <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button type="button" variant={variant} loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
