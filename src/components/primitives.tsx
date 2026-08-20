"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ variant = "primary", className = "", loading = false, disabled, children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "subtle" | "danger"; loading?: boolean }) {
  const base = "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
  const variants = {
    primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
    ghost: "border border-ink-200 bg-white text-ink-700 hover:bg-ink-50",
    subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    danger: "bg-error-600 text-white shadow-sm hover:bg-error-700",
  } as const;
  return (
    <button className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} {...props}>
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

/** Small pill button for a table row action — replaces the ad-hoc
 * `<button className="rounded-lg bg-brand-50 px-3 py-1.5...">` markup that
 * used to be copy-pasted per page/module. */
export function RowActionButton({ tone = "brand", className = "", children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "brand" | "error" | "ink" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    error: "bg-error-50 text-error-700 hover:bg-error-100",
    ink: "bg-ink-100 text-ink-600 hover:bg-ink-200",
  } as const;
  return (
    <button
      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const fieldBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink-800 outline-none transition placeholder:text-ink-400 focus:ring-4";
const fieldOk = "border-ink-200 focus:border-brand-500 focus:ring-brand-500/10";
const fieldErr = "border-error-400 focus:border-error-500 focus:ring-error-500/10";

export function Field({ label, hint, error, className = "", ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <input className={`${fieldBase} ${error ? fieldErr : fieldOk} ${className}`} {...props} />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextArea({ label, hint, error, className = "", ...props }:
  TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <textarea className={`${fieldBase} resize-none ${error ? fieldErr : fieldOk} ${className}`} rows={3} {...props} />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

export function Select({ label, hint, error, children, className = "", ...props }:
  SelectHTMLAttributes<HTMLSelectElement> & { label?: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <select className={`${fieldBase} ${error ? fieldErr : fieldOk} ${className}`} {...props}>{children}</select>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card shadow-sm ${className}`}>{children}</div>;
}

/** Small labelled key/value block reused in detail-page summary grids
 * (request/branch/trip detail headers) — pulled out so every module's
 * detail page renders these identically instead of hand-rolling the
 * `<div className="text-xs text-ink-400">…` pair per field each time. */
export function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-ink-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-ink-800">{children}</div>
    </div>
  );
}

/** Circular initials avatar for a username — reused wherever a person is
 * referenced in a table row or detail header (requester, approver, payer). */
export function Avatar({ name, size = "sm" }: { name: string; size?: "sm" | "md" }) {
  const initials = (name || "?").trim().slice(0, 2).toUpperCase();
  const cls = size === "md" ? "h-9 w-9 text-sm" : "h-7 w-7 text-[11px]";
  return (
    <span className={`grid ${cls} shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700`}>
      {initials}
    </span>
  );
}

/** Small inline tag for a boolean classification flag on a row (e.g. a cash
 * request's Office/File/Trip/IOU flags) — deliberately quieter than Badge,
 * which is reserved for the row's primary status. */
export function Tag({ children, tone = "ink" }: { children: ReactNode; tone?: "ink" | "brand" | "warning" }) {
  const tones = {
    ink: "bg-ink-100 text-ink-600",
    brand: "bg-brand-50 text-brand-700",
    warning: "bg-warning-50 text-warning-700",
  } as const;
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

const TONES: Record<string, { cls: string; dot: string }> = {
  // success
  active: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  paid: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  available: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  completed: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  released: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  exited: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  approved: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  closed: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  // neutral
  draft: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  planned: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  opened: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  not_paid: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  // brand / in progress
  in_transit: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  on_trip: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  sent: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  // error
  overdue: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  cancelled: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  rejected: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  past_due: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  failed: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  suspended: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  inactive: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  // warning
  requested: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  pending: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  invited: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  high: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  urgent: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  trialing: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  limited: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  partially_paid: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
};
export function Badge({ value }: { value: string }) {
  const tone = TONES[value] ?? { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${tone.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {String(value).replace(/_/g, " ")}
    </span>
  );
}
