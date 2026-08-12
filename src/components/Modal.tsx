"use client";
import type { ReactNode } from "react";

const SIZES = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-3xl" } as const;

export function Modal({
  open, onClose, title, subtitle, icon, size = "md", children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional one-line description under the title — e.g. "Pay 3 approved
   * requests in a single transaction." */
  subtitle?: string;
  icon?: ReactNode;
  /** Defaults to "md" (max-w-lg), the previous fixed width — every existing
   * caller keeps its current size unless it opts into a wider one. */
  size?: keyof typeof SIZES;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className={`card-elevated max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 ${SIZES[size]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {icon && <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>}
            <div>
              <h3 className="text-lg font-bold text-ink-900">{title}</h3>
              {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} className="shrink-0 rounded-lg p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-600" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
