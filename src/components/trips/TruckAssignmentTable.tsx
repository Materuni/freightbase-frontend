"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Badge, RowActionButton } from "@/components/primitives";
import { IconTruck } from "@/components/icons";
import { TruckAssignmentModal } from "./TruckAssignmentModal";
import {
  TripDataTable,
  TripDetailSection,
  TripTableCell,
  TripTableRow,
} from "./TripDetailSection";
import type { TruckAssignment } from "./types";
import { cargoTypeLabel, formatDateTime } from "./formatters";
import { money } from "./money";

const COLUMNS = [
  { key: "truck", label: "Truck unit" },
  { key: "driver", label: "Driver" },
  { key: "cargo", label: "Cargo" },
  { key: "status", label: "Status" },
  { key: "quotation", label: "Quotation", align: "right" as const },
  { key: "departure", label: "Departure" },
  { key: "arrival", label: "Arrival" },
  { key: "return", label: "Return" },
];

interface TruckAssignmentTableProps {
  tripId: string;
  currency: string;
  canEdit: boolean;
  assignments: TruckAssignment[];
  loading: boolean;
  onRefresh: () => void;
}

export function TruckAssignmentTable({
  tripId, currency, canEdit, assignments, loading, onRefresh,
}: TruckAssignmentTableProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TruckAssignment | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Remove this truck assignment?")) return;
    setRemoving(id);
    try {
      await api.delete(`/api/v1/truck-assignments/${id}/`);
      onRefresh();
    } finally {
      setRemoving(null);
    }
  }

  const columns = canEdit ? [...COLUMNS, { key: "actions", label: "" }] : COLUMNS;

  return (
    <>
      <TripDetailSection
        title="Truck assignments"
        subtitle="Vehicles and drivers assigned to this trip"
        icon={<IconTruck className="h-5 w-5" />}
        action={
          canEdit ? (
            <Button variant="ghost" onClick={() => { setEditing(null); setModalOpen(true); }}>
              + Add assignment
            </Button>
          ) : undefined
        }
        noPadding
      >
        <TripDataTable
          columns={columns}
          minWidth="900px"
          loading={loading}
          empty={!loading && assignments.length === 0 ? "No truck assignments yet." : undefined}
        >
            {assignments.map((a) => (
              <TripTableRow key={a.id}>
                <TripTableCell className="font-medium text-ink-800">
                  <Link href={`/trips/${tripId}/assignments/${a.id}`} className="text-brand-600 hover:text-brand-700">
                    {a.truck_unit_display || a.vehicle_name}
                  </Link>
                </TripTableCell>
                <TripTableCell>{a.driver_name}</TripTableCell>
                <TripTableCell>
                  <span className="font-medium">{cargoTypeLabel(a.cargo_type)}</span>
                  {a.cargo_type === "loose" && a.cargo_weight && (
                    <span className="ml-1 text-xs text-ink-500">{a.cargo_weight} t</span>
                  )}
                </TripTableCell>
                <TripTableCell><Badge value={a.assignment_status} /></TripTableCell>
                <TripTableCell align="right" className="font-medium text-ink-900">
                  {money(a.quotation_amount, currency)}
                </TripTableCell>
                <TripTableCell className="text-ink-600">{formatDateTime(a.departure_time)}</TripTableCell>
                <TripTableCell className="text-ink-600">{formatDateTime(a.arrival_time)}</TripTableCell>
                <TripTableCell className="text-ink-600">{formatDateTime(a.return_time)}</TripTableCell>
                {canEdit && (
                  <TripTableCell align="right">
                    <div className="flex justify-end gap-2">
                      <RowActionButton onClick={() => { setEditing(a); setModalOpen(true); }}>Edit</RowActionButton>
                      <RowActionButton tone="error" disabled={removing === a.id} onClick={() => remove(a.id)}>
                        Remove
                      </RowActionButton>
                    </div>
                  </TripTableCell>
                )}
              </TripTableRow>
            ))}
        </TripDataTable>
      </TripDetailSection>

      <TruckAssignmentModal
        open={modalOpen}
        tripId={tripId}
        currency={currency}
        assignment={editing}
        existingAssignments={assignments}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onDone={onRefresh}
      />
    </>
  );
}
