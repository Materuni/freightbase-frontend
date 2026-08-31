"use client";
import type { ButtonHTMLAttributes, ChangeEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";
import { formatDisplayLabel } from "@/lib/textFormatting";
import { DatePicker } from "@/components/form/DatePicker";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({
  variant = "primary", className = "", loading = false, loadingLabel, disabled, children, type, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "cta" | "secondary" | "ghost" | "subtle" | "danger";
  loading?: boolean;
  /** Shown with the spinner while `loading`. Defaults to Submitting… / Processing…. */
  loadingLabel?: string;
}) {
  const base = "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50";
  // CTA hierarchy (doc §25A): `cta` is the orange conversion action,
  // `primary` the deep-teal workhorse, `secondary` the teal outline.
  // Note `cta` uses dark ink on orange — white on #FF7C46 is 2.55:1 and
  // fails WCAG AA, while ink-900 on it is 6.1:1.
  const variants = {
    primary: "bg-deep-600 text-white shadow-sm hover:bg-deep-700",
    cta: "btn-cta font-bold hover:brightness-100",
    secondary: "border border-brand-600 bg-transparent text-brand-700 hover:bg-brand-50",
    ghost: "border border-ink-200 bg-white text-ink-700 hover:bg-ink-50",
    subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    danger: "bg-error-600 text-white shadow-sm hover:bg-error-700",
  } as const;
  const busyLabel = loadingLabel ?? (type === "submit" ? "Submitting…" : "Processing…");
  return (
    <button type={type} className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} {...props}>
      {loading ? (
        <>
          <Spinner className="h-4 w-4" />
          {busyLabel}
        </>
      ) : children}
    </button>
  );
}

function PageLoaderMark() {
  return (
    <svg className="page-loader-mark" viewBox="0 0 240 96" fill="none" aria-hidden>
      <rect className="page-loader-hull" x="88" y="20" width="64" height="56" rx="2" />
      <line className="page-loader-rib" x1="96" y1="36" x2="144" y2="36" />
      <line className="page-loader-rib" x1="96" y1="50" x2="144" y2="50" />
      <line className="page-loader-rib" x1="96" y1="64" x2="144" y2="64" />
      <g className="page-loader-door page-loader-door-left">
        <rect x="56" y="22" width="32" height="52" rx="1.5" />
        <line x1="64" y1="30" x2="64" y2="66" />
        <rect x="80" y="42" width="5" height="10" rx="0.5" />
      </g>
      <g className="page-loader-door page-loader-door-right">
        <rect x="152" y="22" width="32" height="52" rx="1.5" />
        <line x1="176" y1="30" x2="176" y2="66" />
        <rect x="155" y="42" width="5" height="10" rx="0.5" />
      </g>
    </svg>
  );
}

/** Centered logistics mark for a page or detail pane waiting on its first fetch. */
export function PageLoader({ label = "Loading…", fill = true }: { label?: string; fill?: boolean }) {
  return (
    <div className={`flex w-full flex-col items-center justify-center gap-3 ${fill ? "min-h-[calc(100dvh-12rem)]" : ""}`}>
      <PageLoaderMark />
      <p className="text-sm text-ink-400">{label}</p>
    </div>
  );
}

/** Placeholder rows matching the ResourcePage table skeleton. */
export function TableSkeletonRows({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={`skeleton-${i}`} className="border-b border-ink-100 last:border-0">
      {Array.from({ length: columns }).map((_, j) => (
        <td key={j} className="px-4 py-3">
          <div className="h-4 w-full max-w-32 animate-pulse rounded bg-ink-100" />
        </td>
      ))}
    </tr>
  ));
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
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm font-medium text-ink-800 shadow-sm outline-none transition placeholder:font-normal placeholder:text-ink-400 focus:ring-4";
const fieldOk = "border-[var(--color-field-border)] focus:border-brand-600 focus:ring-brand-600/15";
const fieldErr = "border-error-500 focus:border-error-600 focus:ring-error-500/15";

export function Field({ label, hint, error, className = "", type, id, value, onChange, disabled, required, min, max, placeholder, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  if (type === "date") {
    return (
      <DatePicker
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        className={className}
        value={value == null ? "" : String(value)}
        disabled={disabled}
        required={required}
        placeholder={typeof placeholder === "string" ? placeholder : "YYYY-MM-DD"}
        minDate={typeof min === "string" ? min : undefined}
        maxDate={typeof max === "string" ? max : undefined}
        onValueChange={(next) => {
          onChange?.({ target: { value: next } } as ChangeEvent<HTMLInputElement>);
        }}
      />
    );
  }
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <input
        id={fieldId}
        type={type}
        className={`${fieldBase} ${error ? fieldErr : fieldOk} ${className}`}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        min={min}
        max={max}
        placeholder={placeholder}
        {...props}
      />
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
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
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
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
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
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${tone.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {formatDisplayLabel(value) || String(value).replace(/_/g, " ")}
    </span>
  );
}
