"use client";
import type { ReactNode } from "react";
import { formatDisplayLabel } from "@/lib/textFormatting";

export const tripTableHeadClass =
  "border-y border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500";
export const tripThClass = "px-6 py-3 whitespace-nowrap";
export const tripTdClass = "px-6 py-3.5 text-ink-700";

export function TripDetailSection({
  title,
  subtitle,
  icon,
  action,
  children,
  noPadding,
  tone = "bg-brand-50 text-brand-600",
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  /** Icon tile colours, as on the clearance file cards (e.g. "bg-success-50 text-success-600"). */
  tone?: string;
  action?: ReactNode;
  children: ReactNode;
  noPadding?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-ink-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          {icon && (
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&>svg]:h-5 [&>svg]:w-5 ${tone}`}>
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-base font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={noPadding ? undefined : "p-6"}>{children}</div>
    </div>
  );
}

export function TripDataTable({
  columns,
  children,
  minWidth = "640px",
  empty,
  loading,
  loadingMessage = "Loading…",
}: {
  columns: { key: string; label: string; align?: "left" | "right" }[];
  children: ReactNode;
  minWidth?: string;
  empty?: ReactNode;
  loading?: boolean;
  loadingMessage?: string;
}) {
  if (loading) {
    return <p className="px-6 py-4 text-sm text-ink-400">{loadingMessage}</p>;
  }

  if (empty) {
    return (
      <div className="mx-6 mb-6 rounded-lg border border-dashed border-ink-200 p-8 text-center text-sm text-ink-500">
        {empty}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table
        className="w-full text-sm"
        style={minWidth !== "640px" ? { minWidth } : undefined}
      >
        <thead>
          <tr className={tripTableHeadClass}>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`${tripThClass} ${col.align === "right" ? "text-right" : "text-left"}`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TripTableRow({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <tr className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
      {children}
    </tr>
  );
}

export function TripTableCell({
  children,
  align,
  className = "",
}: {
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  return (
    <td className={`${tripTdClass} ${align === "right" ? "text-right" : ""} ${className}`}>
      {children}
    </td>
  );
}

export type MetricTone = "neutral" | "success" | "warning" | "error" | "brand";

const METRIC_VALUE_TONE: Record<MetricTone, string> = {
  neutral: "text-ink-900",
  success: "text-success-700",
  warning: "text-warning-700",
  error: "text-error-700",
  brand: "text-brand-700",
};

export function TripMetricTile({
  label,
  value,
  hint,
  tone = "neutral",
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: MetricTone;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div>
        <div className="mb-1 h-3 w-20 animate-pulse rounded bg-ink-100" />
        <div className="h-7 w-32 animate-pulse rounded bg-ink-100" />
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${METRIC_VALUE_TONE[tone]}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

export function TripMetricGrid({
  children,
  className = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export const EXPENSE_STATUS_STYLES: Record<string, string> = {
  pending: "bg-warning-50 text-warning-700",
  approved: "bg-brand-50 text-brand-700",
  paid: "bg-success-50 text-success-700",
  partially_paid: "bg-warning-50 text-warning-700",
  not_paid: "bg-ink-100 text-ink-600",
  rejected: "bg-error-50 text-error-700",
  cancelled: "bg-error-50 text-error-700",
};

export function ExpenseStatusPill({ status }: { status: string }) {
  const key = (status || "").toLowerCase();
  const cls = EXPENSE_STATUS_STYLES[key] ?? "bg-ink-100 text-ink-600";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {formatDisplayLabel(status) || "—"}
    </span>
  );
}
