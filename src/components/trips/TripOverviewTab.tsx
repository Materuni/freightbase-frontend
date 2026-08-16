"use client";
import { useMemo } from "react";
import { Card, Badge, SummaryItem } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconLayers, IconTruck, IconUsers } from "@/components/icons";
import { TripLifecycleActions } from "./TripLifecycleActions";
import type { Trip } from "./types";
import { directionLabel, formatDate, quotationModeLabel } from "./formatters";
import { money } from "./money";
import { determineFxFieldConfigs, formatFxRatesSummary } from "@/lib/fxRates";

export function TripOverviewTab({
  trip,
  onUpdated,
}: {
  trip: Trip;
  onUpdated: (trip: Trip) => void;
}) {
  const fxSummary = useMemo(() => {
    const currency = (trip.currency || "TZS") as "TZS" | "USD" | "ZMW";
    return formatFxRatesSummary(currency, trip.fx_rates, determineFxFieldConfigs(currency));
  }, [trip.currency, trip.fx_rates]);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-ink-50 px-4 py-3">
          <span className="text-sm font-semibold text-ink-800">{trip.origin || "—"}</span>
          <span className="text-ink-400">→</span>
          <span className="text-sm font-semibold text-ink-800">{trip.destination}</span>
          <span className="ml-auto"><Badge value={trip.direction} /></span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SummaryItem label="Departure">{formatDate(trip.departure_date)}</SummaryItem>
          <SummaryItem label="Expected return">{formatDate(trip.expected_return_date)}</SummaryItem>
          <SummaryItem label="Actual return">{formatDate(trip.actual_return_date)}</SummaryItem>
          <SummaryItem label="Direction">{directionLabel(trip.direction)}</SummaryItem>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <div className="flex items-center gap-1 text-xs text-ink-400"><IconTruck className="h-3.5 w-3.5" /> Legacy vehicle</div>
            <div className="text-sm font-medium text-ink-800">{trip.vehicle_name || "—"}</div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-xs text-ink-400"><IconUsers className="h-3.5 w-3.5" /> Legacy driver</div>
            <div className="text-sm font-medium text-ink-800">{trip.driver_name || "—"}</div>
          </div>
          <SummaryItem label="Quotation">
            <span className="text-lg font-bold">{money(trip.quotation_amount, trip.currency)}</span>
          </SummaryItem>
          <SummaryItem label="Currency">{trip.currency}</SummaryItem>
          <SummaryItem label="Quotation mode">{quotationModeLabel(trip.quotation_mode)}</SummaryItem>
          {trip.advance_payment_percentage && (
            <SummaryItem label="Advance">{trip.advance_payment_percentage}%</SummaryItem>
          )}
        </div>

        {fxSummary.length > 0 && (
          <div className="mt-5 border-t border-ink-100 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Exchange rates</div>
            <ul className="mt-2 space-y-1 text-sm text-ink-700">
              {fxSummary.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        )}

        {trip.description && (
          <div className="mt-5 border-t border-ink-100 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Description</div>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink-700">{trip.description}</p>
          </div>
        )}

        {trip.special_instructions && (
          <div className="mt-5 border-t border-ink-100 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Special instructions</div>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink-700">{trip.special_instructions}</p>
          </div>
        )}

        {trip.cancellation_reason && (
          <div className="mt-4 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">
            <span className="font-semibold">Cancellation reason: </span>{trip.cancellation_reason}
          </div>
        )}

        <div className="mt-5 border-t border-ink-100 pt-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
            <IconLayers className="h-3.5 w-3.5 text-brand-500" /> Lifecycle actions
          </div>
          <TripLifecycleActions trip={trip} onUpdated={onUpdated} />
        </div>
      </Card>

      <DocumentsPanel appLabel="operations" modelName="trip" objectId={trip.id} />
    </div>
  );
}
