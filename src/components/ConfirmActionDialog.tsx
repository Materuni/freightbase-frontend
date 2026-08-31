"use client";
import type { ReactNode } from "react";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { getModalActionIconKind, ModalActionIconBadge } from "@/components/ModalActionIcon";
import { Button } from "@/components/primitives";

export function ConfirmActionDialog({ open, onClose, onConfirm, title, subtitle, question, confirmLabel = "Confirm", cancelLabel = "Back", variant = "primary", loading = false, children }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string;
  subtitle?: string; question?: string; confirmLabel?: string; cancelLabel?: string;
  variant?: "primary" | "danger"; loading?: boolean; children?: ReactNode;
}) {
  const danger = variant === "danger";
  const questionText = question ?? (danger ? "This cannot be undone. Do you want to continue?" : "Do you want to continue with this action?");
  return (
    <Modal open={open} onClose={onClose} title={title} hideHeader size="md">
      <div className="flex items-start gap-4 pr-8 sm:gap-5">
        <ModalActionIconBadge kind={danger ? "reject" : getModalActionIconKind(title)} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-semibold tracking-tight text-ink-900">{title}</h3>
          {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
          {children && <div className="mt-4 text-sm leading-relaxed text-ink-600">{children}</div>}
          <div className="mt-5"><ModalQuestion tone={danger ? "danger" : "default"}>{questionText}</ModalQuestion></div>
        </div>
      </div>
      <ModalActions>
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
        <Button type="button" variant={variant} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </ModalActions>
    </Modal>
  );
}
