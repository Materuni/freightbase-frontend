"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Badge, RowActionButton } from "@/components/primitives";
import { TruckAssignmentModal } from "./TruckAssignmentModal";
import type { TruckAssignment } from "./types";
import { cargoTypeLabel, formatDateTime } from "./formatters";
import { money } from "./money";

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

  return (
    <>
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-ink-900">Truck assignments</h2>
            <p className="text-sm text-ink-500">Vehicles and drivers assigned to this trip.</p>
          </div>
          {canEdit && (
            <Button variant="ghost" onClick={() => { setEditing(null); setModalOpen(true); }}>
              + Add assignment
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Truck unit</th>
                <th className="px-5 py-3">Driver</th>
                <th className="px-5 py-3">Cargo</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Quotation</th>
                <th className="px-5 py-3">Departure</th>
                <th className="px-5 py-3">Arrival</th>
                <th className="px-5 py-3">Return</th>
                {canEdit && <th className="px-5 py-3" />}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={canEdit ? 9 : 8} className="px-5 py-8 text-center text-ink-400">Loading…</td></tr>
              )}
              {!loading && assignments.length === 0 && (
                <tr><td colSpan={canEdit ? 9 : 8} className="px-5 py-8 text-center text-ink-400">No truck assignments yet.</td></tr>
              )}
              {assignments.map((a) => (
                <tr key={a.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5 font-medium text-ink-800">{a.truck_unit_display || a.vehicle_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{a.driver_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">
                    <div className="font-medium">{cargoTypeLabel(a.cargo_type)}</div>
                    {a.cargo_description && (
                      <div className="max-w-xs truncate text-xs text-ink-500">{a.cargo_description}</div>
                    )}
                    {a.cargo_type === "loose" && a.cargo_weight && (
                      <div className="text-xs text-ink-500">{a.cargo_weight} t</div>
                    )}
                  </td>
                  <td className="px-5 py-3.5"><Badge value={a.assignment_status} /></td>
                  <td className="px-5 py-3.5 font-medium">{money(a.quotation_amount, currency)}</td>
                  <td className="px-5 py-3.5 text-ink-600">{formatDateTime(a.departure_time)}</td>
                  <td className="px-5 py-3.5 text-ink-600">{formatDateTime(a.arrival_time)}</td>
                  <td className="px-5 py-3.5 text-ink-600">{formatDateTime(a.return_time)}</td>
                  {canEdit && (
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <RowActionButton onClick={() => { setEditing(a); setModalOpen(true); }}>Edit</RowActionButton>
                        <RowActionButton tone="error" disabled={removing === a.id} onClick={() => remove(a.id)}>Remove</RowActionButton>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <TruckAssignmentModal
        open={modalOpen}
        tripId={tripId}
        currency={currency}
        assignment={editing}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onDone={onRefresh}
      />
    </>
  );
}
