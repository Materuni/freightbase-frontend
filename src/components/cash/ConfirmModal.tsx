"use client";
import type { ReactNode } from "react";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { getModalActionIconKind, ModalActionIconBadge } from "@/components/ModalActionIcon";
import { Button } from "@/components/primitives";

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  subtitle,
  question,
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
  /** Context line under the title (request number, file BL, person). */
  subtitle?: string;
  /** Explicit “are you sure” line in the highlighted box. */
  question?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  children?: ReactNode;
}) {
  const danger = variant === "danger";
  const questionText = question ?? (danger
    ? "This cannot be undone. Do you want to continue?"
    : "Do you want to continue with this action?");

  return (
    <Modal open={open} onClose={onClose} title={title} hideHeader size="md">
      <div className="flex items-start gap-4 pr-8 sm:gap-5">
        {danger ? (
          <span className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-error-50 text-error-600 shadow-sm ring-1 ring-error-100">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v4m0 4h.01M10.29 3.86l-7.1 12.3A2 2 0 004.9 19h14.2a2 2 0 001.71-2.84l-7.1-12.3a2 2 0 00-3.42 0z" />
            </svg>
          </span>
        ) : (
          <ModalActionIconBadge kind={getModalActionIconKind(title)} size="lg" />
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-semibold tracking-tight text-ink-900">{title}</h3>
          {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
          {children && <div className="mt-4 text-sm leading-relaxed text-ink-600">{children}</div>}
          <div className="mt-5">
            <ModalQuestion tone={danger ? "danger" : "default"}>{questionText}</ModalQuestion>
          </div>
        </div>
      </div>
      <ModalActions>
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button type="button" variant={variant} loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
