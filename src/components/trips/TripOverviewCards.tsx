"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatClientName } from "@/lib/textFormatting";
import { IconFile, IconRevenue } from "@/components/icons";
import { convertAmountToView, formatCurrencyDisplay, parseNumericValue, type CurrencyCode } from "@/lib/tripFxDisplay";
import { TripDetailSection } from "./TripDetailSection";
import type { Trip, TripFinancialSummary } from "./types";
import { directionLabel, formatDate } from "./formatters";

function Field({ label, children, wide, tone = "text-ink-900" }: { label: string; children: ReactNode; wide?: boolean; tone?: string }) {
  return (
    <div className={`min-w-0 ${wide ? "lg:col-span-2" : ""}`}>
      <p className="mb-1 text-xs text-ink-500">{label}</p>
      <p className={`break-words text-sm font-medium ${tone}`}>{children}</p>
    </div>
  );
}

/* ── Trip information ──────────────────────────────────────────── */
/* Thosmamis' Trip Information card, field for field: trip number, direction,
   client, who created it, the dates, the quotation and currency, then the
   route and rates. Trucks and drivers live in Truck assignments, below. */
export function TripInformationCard({ trip, fxLines }: { trip: Trip; fxLines: string[] }) {
  const quote = parseNumericValue(trip.total_quotation ?? trip.quotation_amount);
  const client = formatClientName(trip.client_name) || trip.client_name;
  return (
    <TripDetailSection title="Trip information" icon={<IconFile />}>
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Trip number">{trip.reference}</Field>
        <Field label="Trip direction">{directionLabel(trip.direction)}</Field>
        <Field label="Client">
          {trip.client && client
            ? <Link href={`/clients/${trip.client}`} className="text-brand-600 hover:text-brand-700">{client}</Link>
            : client || "—"}
        </Field>
        <Field label="Created by">{trip.created_by_name || "—"}</Field>
        <Field label="Departure date">{formatDate(trip.departure_date)}</Field>
        <Field label="Expected return">{trip.expected_return_date ? formatDate(trip.expected_return_date) : "Not specified"}</Field>
        <Field label="Total quotation" tone="text-success-700">
          {Number.isFinite(quote) ? formatCurrencyDisplay(quote, trip.currency || "TZS") : "—"}
        </Field>
        <Field label="Quotation currency">{trip.currency || "—"}</Field>
        <Field label="Origin / point of loading" wide>{trip.origin || "—"}</Field>
        <Field label="Destination" wide>{trip.destination || "—"}</Field>
        {fxLines.length > 0 && <Field label="Exchange rates" wide>{fxLines.join(" · ")}</Field>}
      </div>
      {trip.trip_status === "cancelled" && trip.cancellation_reason ? (
        <p className="mt-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <span className="font-semibold">Cancelled: </span>{trip.cancellation_reason}
        </p>
      ) : null}
      {(trip.description || trip.special_instructions) && (
        <div className="mt-4 space-y-3 border-t border-ink-200 pt-4">
          {trip.description ? (
            <div>
              <p className="mb-1 text-xs text-ink-500">Description</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-900">{trip.description}</p>
            </div>
          ) : null}
          {trip.special_instructions ? (
            <div>
              <p className="mb-1 text-xs text-ink-500">Special instructions</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-900">{trip.special_instructions}</p>
            </div>
          ) : null}
        </div>
      )}
    </TripDetailSection>
  );
}

/* ── Financial details ─────────────────────────────────────────── */
/* Same card as the clearance file's: four figures, then billed / spent /
   gross profit. Payments live in Invoices & payments, below. */
export function TripFinancialDetailsCard({
  trip,
  summary,
  loading,
  fxLines,
  rates,
}: {
  trip: Trip;
  summary: TripFinancialSummary | null;
  loading?: boolean;
  fxLines: string[];
  rates: Record<CurrencyCode, number>;
}) {
  const tripCurrency = (trip.currency || "TZS") as CurrencyCode;
  const cur = (summary?.currency || tripCurrency) as CurrencyCode;
  const n = (v: string | number | null | undefined) => {
    const x = parseNumericValue(v);
    return Number.isFinite(x) ? x : 0;
  };
  const fmt = (v: number) => formatCurrencyDisplay(v, cur);
  /** The same amount in the trip's other currency, e.g. "(USD 4,820.00)" -- only when a rate is set. */
  const eq = (amount: number) => {
    if (!amount) return "";
    const parts = (["TZS", "USD", "ZMW"] as CurrencyCode[])
      .filter((c) => c !== cur)
      .map((c) => {
        const v = convertAmountToView(amount, cur, c, tripCurrency, rates);
        return Number.isFinite(v) ? formatCurrencyDisplay(v, c) : null;
      })
      .filter(Boolean);
    return parts.length ? `(${parts.join(" · ")})` : "";
  };

  const billed = n(summary?.total_billable);
  const spent = n(summary?.expenses_paid) + n(summary?.fuel_cost);
  const profit = billed - spent;
  const advancePct = n(summary?.advance_payment_percentage);

  const tiles: [string, ReactNode][] = [
    ["Quoted amount", fmt(n(summary?.quotation_amount ?? trip.total_quotation))],
    ["Additional charges", fmt(n(summary?.additional_charges_total))],
    ["Advance payment", advancePct > 0 ? `${advancePct}%` : "—"],
    ["Exchange rate", fxLines.length ? fxLines.map((l) => <span key={l} className="block">{l}</span>) : "—"],
  ];

  return (
    <TripDetailSection
      title="Financial details"
      subtitle={`What the client is billed, in ${cur}.`}
      icon={<IconRevenue />}
      tone="bg-success-50 text-success-600"
      noPadding
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-6 py-5 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium text-ink-500">{label}</dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums text-ink-900">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-3 gap-4 border-t border-ink-200 bg-ink-50/80 px-6 py-4">
        {([
          ["Billed", billed, "text-ink-900"],
          ["Spent so far", spent, "text-ink-900"],
          ["Gross profit", profit, profit < 0 ? "text-error-600" : "text-success-600"],
        ] as const).map(([label, value, tone]) => (
          <div key={label} className="min-w-0">
            <p className="text-xs font-medium text-ink-500">{label}</p>
            <p className={`mt-1 text-sm font-semibold tabular-nums ${tone}`}>
              {loading && !summary ? "…" : fmt(value)}
              {summary && eq(value) ? <span className="ml-1.5 text-xs font-normal text-ink-500">{eq(value)}</span> : null}
            </p>
            {label === "Gross profit" && summary && billed > 0 ? (
              <p className="text-[11px] tabular-nums text-ink-500">{((profit / billed) * 100).toFixed(1)}% margin</p>
            ) : null}
          </div>
        ))}
      </div>
      {summary?.multi_currency_note ? (
        <p className="border-t border-ink-100 px-6 py-2.5 text-xs text-warning-700">{summary.multi_currency_note}</p>
      ) : null}
      <p className="border-t border-ink-100 px-6 py-2.5 text-[11px] text-ink-500">
        Spent so far counts paid cash requests and issued fuel. For the full breakdown, see the Finance tab.
      </p>
    </TripDetailSection>
  );
}
