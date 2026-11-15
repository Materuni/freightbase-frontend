"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Badge, Button } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconTruck } from "@/components/icons";
import { determineFxFieldConfigs, formatFxRatesSummary } from "@/lib/fxRates";
import { formatCurrencyDisplay, parseNumericValue } from "@/lib/tripFxDisplay";
import { TripDetailSection } from "./TripDetailSection";
import { TripFinancialDetailsCard, TripInformationCard } from "./TripOverviewCards";
import { TripInvoicesCard } from "./TripInvoicesCard";
import { TripExpensesOverview } from "./TripExpensesOverview";
import { useTripFxState } from "./TripCurrencyPanel";
import type { FuelOrder, Trip, TransportationExpense, TripFinancialSummary, TruckAssignment } from "./types";
import { cargoTypeLabel, containerTypeLabel } from "./formatters";

/* Trip overview, in the order of Thosmamis' trip page and our clearance file
   page: what the trip is (information + details), what it is worth
   (financial details, invoices), who is carrying it (trucks), what it has
   cost (cash and fuel), then documents. */

const PREVIEW_TRUCKS = 8;

function cargoLine(a: TruckAssignment) {
  if (a.cargo_type === "container") {
    return [a.container_type ? containerTypeLabel(a.container_type) : "", a.container_number].filter(Boolean).join(" · ");
  }
  const weight = parseNumericValue(a.cargo_weight);
  return [Number.isFinite(weight) && weight > 0 ? `${weight.toLocaleString()} t` : "", a.cargo_description].filter(Boolean).join(" · ");
}

function TruckAssignmentsCard({ trip, assignments, loading }: { trip: Trip; assignments: TruckAssignment[]; loading?: boolean }) {
  const shown = assignments.slice(0, PREVIEW_TRUCKS);
  const total = assignments.reduce((s, a) => {
    const v = parseNumericValue(a.quotation_amount);
    return s + (Number.isFinite(v) ? v : 0);
  }, 0);
  const th = "px-5 py-3 text-left text-xs font-medium text-ink-500";
  const td = "px-5 py-3.5 text-sm text-ink-700";
  return (
    <TripDetailSection
      title="Truck assignments"
      subtitle={`${assignments.length} truck${assignments.length === 1 ? "" : "s"} on this trip`}
      icon={<IconTruck />}
      tone="bg-deep-500/10 text-deep-600"
      action={(
        <Link href={`/trips/${trip.id}/assignments`}>
          <Button variant="ghost">{assignments.length > 0 ? "Manage trucks" : "Assign trucks"}</Button>
        </Link>
      )}
      noPadding
    >
      {loading ? (
        <p className="px-6 py-5 text-sm text-ink-400">Loading trucks…</p>
      ) : assignments.length === 0 ? (
        <div className="m-6 rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
          No trucks assigned yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-ink-200">
            <thead className="bg-ink-50">
              <tr>
                <th className={`${th} pl-6`}>Truck unit</th>
                <th className={th}>Driver</th>
                <th className={th}>Cargo</th>
                <th className={th}>Status</th>
                <th className={`${th} pr-6 text-right`}>Quotation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {shown.map((a) => {
                const cargo = cargoLine(a);
                return (
                  <tr key={a.id} className="hover:bg-ink-50/60">
                    <td className={`${td} pl-6`}>
                      <Link href={`/trips/${trip.id}/assignments/${a.id}`} className="font-semibold text-brand-600 hover:text-brand-700">
                        {a.truck_unit_display || a.vehicle_name}
                      </Link>
                    </td>
                    <td className={td}>{a.driver_name || "—"}</td>
                    <td className={td}>
                      <span className="font-medium text-ink-800">{cargoTypeLabel(a.cargo_type)}</span>
                      {cargo ? <span className="block max-w-[28ch] truncate text-xs text-ink-500" title={cargo}>{cargo}</span> : null}
                    </td>
                    <td className={td}><Badge value={a.assignment_status} /></td>
                    <td className={`${td} pr-6 text-right font-medium tabular-nums text-ink-900`}>
                      {formatCurrencyDisplay(parseNumericValue(a.quotation_amount) || 0, trip.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-ink-200 bg-ink-50/70">
              <tr>
                <td className={`${td} pl-6 font-semibold text-ink-600`} colSpan={4}>
                  {assignments.length > PREVIEW_TRUCKS ? (
                    <Link href={`/trips/${trip.id}/assignments`} className="text-brand-600 hover:text-brand-700">
                      View all {assignments.length} trucks →
                    </Link>
                  ) : "Total"}
                </td>
                <td className={`${td} pr-6 text-right font-semibold tabular-nums text-ink-900`}>{formatCurrencyDisplay(total, trip.currency)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TripDetailSection>
  );
}

export function TripOverviewTab({
  trip,
  assignments,
  assignmentsLoading,
  summary,
  summaryLoading,
}: {
  trip: Trip;
  assignments: TruckAssignment[];
  assignmentsLoading?: boolean;
  summary: TripFinancialSummary | null;
  summaryLoading?: boolean;
}) {
  const fx = useTripFxState(trip);
  const fxLines = useMemo(() => {
    const currency = (trip.currency || "TZS") as "TZS" | "USD" | "ZMW";
    return formatFxRatesSummary(currency, trip.fx_rates, determineFxFieldConfigs(currency));
  }, [trip.currency, trip.fx_rates]);

  const [expenses, setExpenses] = useState<TransportationExpense[]>([]);
  const [fuel, setFuel] = useState<FuelOrder[]>([]);
  const [moneyLoading, setMoneyLoading] = useState(true);

  useEffect(() => {
    setMoneyLoading(true);
    Promise.all([
      api.get(`/api/v1/transportation-expenses/?trip=${trip.id}`).then((r) => setExpenses(apiList(r.data))).catch(() => setExpenses([])),
      api.get(`/api/v1/fuel-orders/?trip=${trip.id}`).then((r) => setFuel(apiList(r.data))).catch(() => setFuel([])),
    ]).finally(() => setMoneyLoading(false));
  }, [trip.id]);

  const agreed = {
    amount: summary ? parseNumericValue(summary.total_billable) || 0 : parseNumericValue(trip.total_quotation ?? trip.quotation_amount) || 0,
    currency: summary?.currency || trip.currency || "TZS",
  };

  return (
    <div className="space-y-6">
      <TripInformationCard trip={trip} fxLines={fxLines} />

      <TripFinancialDetailsCard
        trip={trip}
        summary={summary}
        loading={summaryLoading}
        fxLines={fxLines}
        rates={fx.effectiveFxRates}
      />

      <TripInvoicesCard
        tripId={trip.id}
        refreshKey={trip.updated_at}
        agreed={agreed}
        agreedNote={summary && parseNumericValue(summary.additional_charges_total) > 0
          ? `incl. ${parseNumericValue(summary.additional_charges_total).toLocaleString("en-US", { minimumFractionDigits: 2 })} charges` : undefined}
        client={{ id: trip.client, name: trip.client_name }}
      />

      <TruckAssignmentsCard trip={trip} assignments={assignments} loading={assignmentsLoading} />

      <TripExpensesOverview
        tripId={trip.id}
        expenses={expenses}
        fuel={fuel}
        loading={moneyLoading}
      />

      <DocumentsPanel appLabel="operations" modelName="trip" objectId={trip.id} />
    </div>
  );
}
