"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Badge, SummaryItem } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconCash, IconLayers, IconTruck, IconUsers } from "@/components/icons";
import { TripExpensesTable } from "./TripExpensesTable";
import { TripFinancialSection } from "./TripFinancialSnapshot";
import {
  TripDataTable,
  TripDetailSection,
  TripTableCell,
  TripTableRow,
} from "./TripDetailSection";
import type { Trip, TransportationExpense, TripFinancialSummary, TruckAssignment } from "./types";
import { cargoTypeLabel, formatDate } from "./formatters";
import { money } from "./money";
import { determineFxFieldConfigs, formatFxRatesSummary } from "@/lib/fxRates";

const ASSIGNMENT_COLUMNS = [
  { key: "truck", label: "Truck unit" },
  { key: "driver", label: "Driver" },
  { key: "cargo", label: "Cargo" },
  { key: "status", label: "Status" },
  { key: "quotation", label: "Quotation", align: "right" as const },
];

export function TripOverviewTab({
  trip,
  assignments,
  summary,
  summaryLoading,
}: {
  trip: Trip;
  assignments: TruckAssignment[];
  summary: TripFinancialSummary | null;
  summaryLoading?: boolean;
}) {
  const fxSummary = useMemo(() => {
    const currency = (trip.currency || "TZS") as "TZS" | "USD" | "ZMW";
    return formatFxRatesSummary(currency, trip.fx_rates, determineFxFieldConfigs(currency));
  }, [trip.currency, trip.fx_rates]);

  const [expenses, setExpenses] = useState<TransportationExpense[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);

  useEffect(() => {
    setExpensesLoading(true);
    api.get(`/api/v1/transportation-expenses/?trip=${trip.id}`)
      .then((r) => setExpenses(apiList(r.data)))
      .catch(() => setExpenses([]))
      .finally(() => setExpensesLoading(false));
  }, [trip.id]);

  const showLegacyVehicle = assignments.length === 0 && (trip.vehicle_name || trip.driver_name);
  const previewAssignments = assignments.slice(0, 6);

  return (
    <div className="space-y-6">
      <TripDetailSection
        title="Trip information"
        subtitle="Schedule, route context, and notes"
        icon={<IconLayers className="h-5 w-5" />}
      >
        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-ink-200 bg-ink-50 px-4 py-3">
          <span className="text-sm font-semibold text-ink-900">{trip.origin || "—"}</span>
          <span className="text-ink-400" aria-hidden>→</span>
          <span className="text-sm font-semibold text-ink-900">{trip.destination}</span>
          <Badge value={trip.direction} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryItem label="Departure">{formatDate(trip.departure_date)}</SummaryItem>
          <SummaryItem label="Expected return">{formatDate(trip.expected_return_date)}</SummaryItem>
          <SummaryItem label="Actual return">{formatDate(trip.actual_return_date)}</SummaryItem>
          <SummaryItem label="Created by">{trip.created_by_name || "—"}</SummaryItem>
          <SummaryItem label="Last updated by">{trip.updated_by_name || "—"}</SummaryItem>
        </div>

        {showLegacyVehicle && (
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-ink-100 pt-5 sm:grid-cols-4">
            <div>
              <div className="flex items-center gap-1 text-xs font-medium text-ink-400">
                <IconTruck className="h-3.5 w-3.5" /> Legacy vehicle
              </div>
              <div className="mt-0.5 text-sm font-semibold text-ink-800">{trip.vehicle_name || "—"}</div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-xs font-medium text-ink-400">
                <IconUsers className="h-3.5 w-3.5" /> Legacy driver
              </div>
              <div className="mt-0.5 text-sm font-semibold text-ink-800">{trip.driver_name || "—"}</div>
            </div>
          </div>
        )}

        {fxSummary.length > 0 && (
          <div className="mt-5 rounded-lg border border-ink-100 bg-ink-50/50 p-4">
            <div className="text-xs font-medium text-ink-500">Exchange rates</div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-700">
              {fxSummary.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        )}

        {trip.description && (
          <div className="mt-5 border-t border-ink-100 pt-5">
            <div className="text-xs font-medium text-ink-500">Description</div>
            <p className="mt-1 text-sm text-ink-700">{trip.description}</p>
          </div>
        )}

        {trip.special_instructions && (
          <div className="mt-5 border-t border-ink-100 pt-5">
            <div className="text-xs font-medium text-ink-500">Special instructions</div>
            <p className="mt-1 text-sm text-ink-700">{trip.special_instructions}</p>
          </div>
        )}

        {trip.cancellation_reason && (
          <div className="mt-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
            <span className="font-semibold">Cancellation: </span>{trip.cancellation_reason}
          </div>
        )}
      </TripDetailSection>

      <TripFinancialSection summary={summary} loading={summaryLoading} />

      <TripDetailSection
        title="Truck assignments"
        subtitle={`${assignments.length} truck${assignments.length === 1 ? "" : "s"} on this trip`}
        icon={<IconTruck className="h-5 w-5" />}
        action={
          assignments.length > 0 ? (
            <Link href={`/trips/${trip.id}/assignments`}>
              <Button variant="ghost">View all</Button>
            </Link>
          ) : undefined
        }
        noPadding
      >
        <TripDataTable
          columns={ASSIGNMENT_COLUMNS}
          empty={previewAssignments.length === 0 ? "No truck assignments yet." : undefined}
        >
          {previewAssignments.map((a) => (
            <TripTableRow key={a.id}>
              <TripTableCell className="font-medium text-ink-800">
                <Link href={`/trips/${trip.id}/assignments/${a.id}`} className="text-brand-600 hover:text-brand-700">
                  {a.truck_unit_display || a.vehicle_name}
                </Link>
              </TripTableCell>
              <TripTableCell>{a.driver_name}</TripTableCell>
              <TripTableCell>{cargoTypeLabel(a.cargo_type)}</TripTableCell>
              <TripTableCell><Badge value={a.assignment_status} /></TripTableCell>
              <TripTableCell align="right" className="font-medium text-ink-900">
                {money(a.quotation_amount, trip.currency)}
              </TripTableCell>
            </TripTableRow>
          ))}
        </TripDataTable>
      </TripDetailSection>

      <TripDetailSection
        title="Expenses & financials"
        subtitle="Track cash requests and disbursements linked to this trip."
        icon={<IconCash className="h-5 w-5" />}
        action={(
          <div className="flex gap-2">
            <Link href={`/trips/${trip.id}/finance`}>
              <Button variant="ghost">Finance</Button>
            </Link>
            <Link href={`/cash/create?type=transportation&trip=${trip.id}`}>
              <Button>Raise cash request</Button>
            </Link>
          </div>
        )}
        noPadding
      >
        <TripExpensesTable
          expenses={expenses}
          assignments={assignments}
          loading={expensesLoading}
          limit={10}
        />
      </TripDetailSection>

      <DocumentsPanel appLabel="operations" modelName="trip" objectId={trip.id} />
    </div>
  );
}
