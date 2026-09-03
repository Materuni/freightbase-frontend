"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Badge, SummaryItem } from "@/components/primitives";
import { IconFuel, IconTruck, IconCash } from "@/components/icons";
import { TruckAssignmentModal } from "./TruckAssignmentModal";
import { TripExpensesTable } from "./TripExpensesTable";
import { TripDetailSection, TripMetricGrid, TripMetricTile } from "./TripDetailSection";
import type { FuelSummaryAssignment, TransportationExpense, Trip, TruckAssignment } from "./types";
import { cargoTypeLabel, containerTypeLabel, formatDateTime } from "./formatters";
import { money } from "./money";

export function TruckAssignmentDetail({
  trip,
  assignment,
  assignments,
  onUpdated,
}: {
  trip: Trip;
  assignment: TruckAssignment;
  assignments: TruckAssignment[];
  onUpdated: () => void;
}) {
  const canEdit = trip.trip_status === "planned";
  const [modalOpen, setModalOpen] = useState(false);
  const [expenses, setExpenses] = useState<TransportationExpense[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [fuelRow, setFuelRow] = useState<FuelSummaryAssignment | null>(null);

  useEffect(() => {
    setExpensesLoading(true);
    api.get(`/api/v1/transportation-expenses/?trip=${trip.id}`)
      .then((r) => {
        const rows = apiList<TransportationExpense>(r.data);
        setExpenses(rows.filter((e) => e.assignment === assignment.id));
      })
      .catch(() => setExpenses([]))
      .finally(() => setExpensesLoading(false));

    api.get(`/api/v1/trips/${trip.id}/fuel-summary/`)
      .then((r) => {
        const row = (r.data.assignments ?? []).find((a: FuelSummaryAssignment) => a.assignment_id === assignment.id);
        setFuelRow(row ?? null);
      })
      .catch(() => setFuelRow(null));
  }, [trip.id, assignment.id]);

  return (
    <div className="space-y-6">
      <TripDetailSection
        title={assignment.truck_unit_display || assignment.vehicle_name}
        subtitle={`${assignment.driver_name} · status follows trip lifecycle`}
        icon={<IconTruck className="h-5 w-5" />}
        action={
          canEdit ? (
            <Button variant="ghost" onClick={() => setModalOpen(true)}>Edit assignment</Button>
          ) : undefined
        }
      >
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Badge value={assignment.assignment_status} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SummaryItem label="Driver">{assignment.driver_name}</SummaryItem>
          <SummaryItem label="Cargo">{cargoTypeLabel(assignment.cargo_type)}</SummaryItem>
          <SummaryItem label="Quotation">{money(assignment.quotation_amount, trip.currency)}</SummaryItem>
          {assignment.cargo_type === "loose" && assignment.cargo_weight && (
            <SummaryItem label="Weight">{assignment.cargo_weight} t</SummaryItem>
          )}
          {assignment.cargo_type === "container" && (
            <SummaryItem label="Container">
              {containerTypeLabel(assignment.container_type)}
              {assignment.container_number ? ` · ${assignment.container_number}` : ""}
            </SummaryItem>
          )}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-ink-100 pt-5 sm:grid-cols-3">
          <SummaryItem label="Departure">{formatDateTime(assignment.departure_time)}</SummaryItem>
          <SummaryItem label="Arrival">{formatDateTime(assignment.arrival_time)}</SummaryItem>
          <SummaryItem label="Return">{formatDateTime(assignment.return_time)}</SummaryItem>
        </div>
        {assignment.cargo_description && (
          <div className="mt-5 border-t border-ink-100 pt-5">
            <div className="text-xs font-medium text-ink-500">Cargo description</div>
            <p className="mt-1 text-sm text-ink-700">{assignment.cargo_description}</p>
          </div>
        )}
        {assignment.special_instructions && (
          <div className="mt-5 border-t border-ink-100 pt-5">
            <div className="text-xs font-medium text-ink-500">Special instructions</div>
            <p className="mt-1 text-sm text-ink-700">{assignment.special_instructions}</p>
          </div>
        )}
      </TripDetailSection>

      <TripDetailSection
        title="Fuel for this truck"
        subtitle="Issued and consumed on this assignment"
        icon={<IconFuel className="h-5 w-5" />}
        action={
          <Link href={`/trips/${trip.id}/fuel`}>
            <Button variant="ghost">Open fuel</Button>
          </Link>
        }
      >
        {fuelRow ? (
          <TripMetricGrid>
            <TripMetricTile label="Issued" value={`${fuelRow.total_issued_liters} L`} />
            <TripMetricTile label="Consumed" value={`${fuelRow.consumed_liters} L`} />
            <TripMetricTile label="Remaining" value={`${fuelRow.remaining_for_trip_liters} L`} />
            <TripMetricTile label="Truck current" value={`${fuelRow.truck_current_liters} L`} />
          </TripMetricGrid>
        ) : (
          <p className="text-sm text-ink-500">No fuel summary for this assignment yet.</p>
        )}
      </TripDetailSection>

      <TripDetailSection
        title="Expenses"
        subtitle="Cash requests linked to this truck"
        icon={<IconCash className="h-5 w-5" />}
        action={
          <Link href={`/cash/create?type=transportation&trip=${trip.id}`}>
            <Button>Raise cash request</Button>
          </Link>
        }
        noPadding
      >
        <TripExpensesTable
          expenses={expenses}
          assignments={assignments}
          loading={expensesLoading}
          emptyMessage="No expenses linked to this truck yet."
        />
      </TripDetailSection>

      <TruckAssignmentModal
        open={modalOpen}
        tripId={trip.id}
        currency={trip.currency}
        assignment={assignment}
        existingAssignments={assignments}
        onClose={() => setModalOpen(false)}
        onDone={() => { setModalOpen(false); onUpdated(); }}
      />
    </div>
  );
}
