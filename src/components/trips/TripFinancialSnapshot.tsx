"use client";
import type { ReactNode } from "react";
import type { TripFinancialSummary } from "./types";
import { money } from "./money";
import { TripMetricGrid, TripMetricTile } from "./TripDetailSection";

function TripSnapshotCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-ink-900">{title}</h2>
      {children}
    </div>
  );
}

function marginHint(margin: number) {
  if (margin >= 20) return "Healthy margin";
  if (margin > 0) return "Positive margin";
  if (margin < 0) return "Negative margin";
  return "Break-even";
}

function actualSpend(summary: TripFinancialSummary) {
  if (summary.actual_spend != null && summary.actual_spend !== "") {
    return Number(summary.actual_spend);
  }
  return Number(summary.expenses_paid) + Number(summary.fuel_cost);
}

function varianceValue(summary: TripFinancialSummary) {
  if (summary.variance != null && summary.variance !== "") {
    return Number(summary.variance);
  }
  return Number(summary.total_billable) - actualSpend(summary);
}

export function TripProfitSnapshot({
  summary,
  loading,
}: {
  summary: TripFinancialSummary | null;
  loading?: boolean;
}) {
  if (!loading && !summary) return null;

  const currency = summary?.currency ?? "TZS";
  const margin = summary?.margin_percent ?? 0;
  const spend = summary ? actualSpend(summary) : 0;
  const variance = summary ? varianceValue(summary) : 0;
  const missingFx = summary?.missing_fx_currencies ?? [];

  return (
    <TripSnapshotCard title="Trip profit snapshot">
      {missingFx.length > 0 && (
        <div className="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-xs text-warning-700">
          Add exchange rates for {missingFx.join(", ")} to include those expenses in spend totals.
        </div>
      )}

      <TripMetricGrid>
        <TripMetricTile
          label="Quoted amount"
          value={summary ? money(summary.total_billable, currency) : "—"}
          hint="Total client quotation"
          loading={loading}
        />
        <TripMetricTile
          label="Actual spend"
          value={summary ? money(spend, currency) : "—"}
          hint="Paid transportation expenses"
          loading={loading}
        />
        <TripMetricTile
          label="Variance"
          value={summary ? money(variance, currency) : "—"}
          hint="Quotation minus paid spend"
          tone={variance >= 0 ? "success" : "error"}
          loading={loading}
        />
        <TripMetricTile
          label="Margin"
          value={summary ? `${margin.toFixed(1)}%` : "—"}
          hint={summary ? marginHint(margin) : undefined}
          tone={margin >= 20 ? "success" : margin < 0 ? "error" : "neutral"}
          loading={loading}
        />
      </TripMetricGrid>
    </TripSnapshotCard>
  );
}

export function TripPaymentSummary({
  summary,
  loading,
}: {
  summary: TripFinancialSummary | null;
  loading?: boolean;
}) {
  if (!loading && !summary) return null;

  const currency = summary?.currency ?? "TZS";
  const outstanding = summary ? Number(summary.outstanding) : 0;
  const pct = summary ? Math.min(100, Math.max(0, summary.payment_progress_percent)) : 0;

  return (
    <TripSnapshotCard title="Payment summary">
      <TripMetricGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <TripMetricTile
          label="Total quotation"
          value={summary ? money(summary.total_billable, currency) : "—"}
          loading={loading}
        />
        {summary?.advance_payment_percentage && (
          <TripMetricTile
            label="Advance payment"
            value={`${summary.advance_payment_percentage}%`}
            hint={
              summary
                ? money(
                    Number(summary.total_billable) * Number(summary.advance_payment_percentage) / 100,
                    currency,
                  )
                : undefined
            }
            tone="brand"
            loading={loading}
          />
        )}
        <TripMetricTile
          label="Total received"
          value={summary ? money(summary.payments_received, currency) : "—"}
          tone="success"
          loading={loading}
        />
        <TripMetricTile
          label="Outstanding"
          value={summary ? money(summary.outstanding, currency) : "—"}
          tone={outstanding > 0 ? "warning" : "neutral"}
          loading={loading}
        />
        <TripMetricTile
          label="Payment progress"
          value={summary ? `${pct.toFixed(1)}%` : "—"}
          loading={loading}
        />
      </TripMetricGrid>

      <p className="mt-4 text-xs text-ink-500">
        View detailed payment records and manage payments in the Finance tab.
      </p>
    </TripSnapshotCard>
  );
}

export function TripFinancialSection({
  summary,
  loading,
}: {
  summary: TripFinancialSummary | null;
  loading?: boolean;
}) {
  return (
    <div className="space-y-6">
      <TripProfitSnapshot summary={summary} loading={loading} />
      <TripPaymentSummary summary={summary} loading={loading} />
    </div>
  );
}
