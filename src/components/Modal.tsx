"use client";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { getModalActionIconKind, ModalActionIconBadge } from "@/components/ModalActionIcon";

const SIZES = { sm: "max-w-lg", md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-3xl" } as const;

export function ModalQuestion({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <div className={`rounded-xl border px-4 py-3.5 text-sm font-medium leading-snug ${
      tone === "danger" ? "border-error-100 bg-error-50 text-error-800" : "border-ink-200 bg-ink-50 text-ink-800"
    }`}>
      {children}
    </div>
  );
}

export function ModalActions({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-6 -mb-6 mt-6 flex flex-col-reverse gap-3 border-t border-ink-100 bg-ink-50/80 px-6 py-4 sm:-mx-8 sm:-mb-7 sm:flex-row sm:justify-end sm:px-8">
      {children}
    </div>
  );
}

export function Modal({
  open, onClose, title, subtitle, icon, size = "md", overflow = "auto", tone, hideHeader, discardMessage, children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Short description under the title — what this action does. */
  subtitle?: string;
  /** Optional override icon. When omitted, a coloured action icon is inferred from the title. */
  icon?: ReactNode;
  size?: keyof typeof SIZES;
  overflow?: "auto" | "visible";
  /** Forces a danger (red) icon — for cancel/reject even when the title is generic. */
  tone?: "default" | "danger";
  /** Skip the standard title row (used by ConfirmModal, which draws its own header). */
  hideHeader?: boolean;
  /** Override the confirmation copy used after a field inside the modal changes. */
  discardMessage?: string;
  children: ReactNode;
}) {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (open) setDirty(false);
  }, [open]);

  useEffect(() => {
    if (!open || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (!dirty || window.confirm(discardMessage ?? "Discard your unsaved changes?")) onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [dirty, discardMessage, onClose, open]);

  const confirmClose = () => !dirty || window.confirm(discardMessage ?? "Discard your unsaved changes?");
  const requestClose = () => { if (confirmClose()) onClose(); };

  if (!open || typeof document === "undefined") return null;
  const kind = tone === "danger" ? "reject" : getModalActionIconKind(title);

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-[2px]" onClick={requestClose}>
      <div
        className={`card-elevated relative flex max-h-[90vh] w-full flex-col rounded-2xl border border-ink-100 bg-white ${
          overflow === "visible" ? "overflow-visible" : "overflow-hidden"
        } ${SIZES[size]}`}
        onClick={(e) => e.stopPropagation()}
        onInputCapture={() => setDirty(true)}
        onChangeCapture={() => setDirty(true)}
        onClickCapture={(event) => {
          const action = (event.target as HTMLElement).closest("button, a");
          if (!action || !dirty) return;
          const label = `${action.getAttribute("aria-label") || ""} ${action.textContent || ""}`.trim();
          if (/^cancel\b/i.test(label) && !confirmClose()) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {hideHeader ? (
          <button
            onClick={requestClose}
            className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-ink-100 text-ink-400 transition hover:bg-ink-200 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
            aria-label="Close"
          >
            ✕
          </button>
        ) : (
          <div className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-8 sm:pt-7">
            <div className="flex min-w-0 items-start gap-3.5">
              <ModalActionIconBadge kind={kind}>{icon}</ModalActionIconBadge>
              <div className="min-w-0 pt-0.5">
                <h3 className="text-lg font-bold tracking-tight text-ink-900">{title}</h3>
                {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-500">{subtitle}</p>}
              </div>
            </div>
            <button
              onClick={requestClose}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-100 text-ink-400 transition hover:bg-ink-200 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        <div className={`px-6 pb-6 sm:px-8 sm:pb-7 ${hideHeader ? "pt-6 sm:pt-8" : "pt-5"} ${overflow === "visible" ? "overflow-visible" : "overflow-y-auto"}`}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
