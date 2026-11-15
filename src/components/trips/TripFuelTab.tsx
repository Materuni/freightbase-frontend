"use client";
import { FuelStatusPill } from "@/components/fuel/format";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Badge, Field, Select, TextArea, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DetailActions } from "@/components/DetailActions";
import { IconFuel, IconTruck } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import {
  TripDataTable,
  TripDetailSection,
  TripMetricGrid,
  TripMetricTile,
  TripTableCell,
  TripTableRow,
} from "./TripDetailSection";
import type {
  FuelCheckpointSegment,
  FuelConsumptionCheckpoint,
  FuelOrder,
  FuelSummary,
  Trip,
  TruckAssignment,
} from "./types";
import { formatDate } from "./formatters";
import { money } from "./money";

const CHECKPOINT_COLUMNS = [
  { key: "segment", label: "Segment" },
  { key: "date", label: "Date" },
  { key: "from", label: "From odo" },
  { key: "to", label: "To odo" },
  { key: "consumed", label: "Consumed" },
  { key: "actions", label: "" },
];

const ORDER_COLUMNS = [
  { key: "order", label: "Order" },
  { key: "liters", label: "Liters" },
  { key: "cost", label: "Cost", align: "right" as const },
  { key: "status", label: "Status" },
  { key: "date", label: "Date" },
];

export function TripFuelTab({
  trip,
  assignments,
}: {
  trip: Trip;
  assignments: TruckAssignment[];
}) {
  const [summary, setSummary] = useState<FuelSummary | null>(null);
  const [fuelOrders, setFuelOrders] = useState<FuelOrder[]>([]);
  const [checkpoints, setCheckpoints] = useState<FuelConsumptionCheckpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [editCheckpoint, setEditCheckpoint] = useState<FuelConsumptionCheckpoint | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [attributeOpen, setAttributeOpen] = useState(false);
  const [recalcLoading, setRecalcLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    const assignmentList = assignments.length
      ? Promise.resolve(assignments)
      : api.get(`/api/v1/truck-assignments/?trip=${trip.id}`).then((r) => apiList<TruckAssignment>(r.data));

    assignmentList
      .then(async (rows: TruckAssignment[]) => {
        const checkpointLists = await Promise.all(
          rows.map((a) =>
            api.get(`/api/v1/fuel-consumption-checkpoints/?truck_assignment=${a.id}`)
              .then((res) => apiList<FuelConsumptionCheckpoint>(res.data))
              .catch(() => []),
          ),
        );
        setCheckpoints(checkpointLists.flat());
      })
      .catch(() => setCheckpoints([]));

    Promise.all([
      api.get(`/api/v1/trips/${trip.id}/fuel-summary/`).then((r) => setSummary(r.data)).catch(() => setSummary(null)),
      api.get(`/api/v1/fuel-orders/?trip=${trip.id}`).then((r) => setFuelOrders(apiList(r.data))).catch(() => setFuelOrders([])),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [trip.id, assignments]);

  const checkpointsByAssignment = useMemo(() => {
    const map = new Map<string, FuelConsumptionCheckpoint[]>();
    for (const cp of checkpoints) {
      const list = map.get(cp.truck_assignment) ?? [];
      list.push(cp);
      map.set(cp.truck_assignment, list);
    }
    return map;
  }, [checkpoints]);

  const activeAssignments = assignments.filter((a) => a.assignment_status !== "cancelled");

  async function handleRecalculateCarryover() {
    setRecalcLoading(true);
    setActionError(null);
    try {
      await api.post(`/api/v1/trips/${trip.id}/recalculate-carryover/`);
      load();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setActionError(detail ?? "Couldn't recalculate carry-over.");
    } finally {
      setRecalcLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-500">Fuel & consumption for trip {trip.reference}</p>
        <DetailActions
          primary={[{
            id: "record-checkpoint",
            label: "Record checkpoint",
            shortLabel: "Record",
            onClick: () => setRecordOpen(true),
          }]}
          overflow={[
            {
              id: "attribute-balance",
              label: "Attribute balance to trip",
              onClick: () => setAttributeOpen(true),
              disabled: trip.trip_status !== "planned",
            },
            {
              id: "recalculate-carryover",
              label: "Recalculate carry-over",
              onClick: () => void handleRecalculateCarryover(),
              loading: recalcLoading,
            },
            {
              id: "fuel-report-pdf",
              label: "Fuel consumption report",
              onClick: () => {},
              disabled: true,
            },
            {
              id: "fuel-report-excel",
              label: "Fuel consumption report (Excel)",
              onClick: () => {},
              disabled: true,
            },
          ]}
        />
      </div>

      <p className="text-sm text-ink-500 -mt-2">
        Total = new orders + fuel carried over from the truck&apos;s tank. Remaining = total − consumed.
        If checkpoints were entered late (after a later trip already started), use &quot;Recalculate carry-over&quot; to correct the carried-over figure.
      </p>

      {actionError && (
        <p className="rounded-lg border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">{actionError}</p>
      )}

      <TripDetailSection
        title="Fuel summary"
        subtitle="Issued, consumed, and remaining fuel across all truck assignments"
        icon={<IconFuel className="h-5 w-5" />}
      >
        {loading && !summary ? (
          <p className="text-sm text-ink-400">Loading…</p>
        ) : summary ? (
          <>
            <TripMetricGrid className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <TripMetricTile label="From orders" value={`${summary.total_from_orders_liters} L`} />
              <TripMetricTile label="From balance" value={`${summary.total_from_balance_liters} L`} />
              <TripMetricTile label="Total issued" value={`${summary.total_total_issued_liters} L`} tone="brand" />
              <TripMetricTile label="Consumed" value={`${summary.total_consumed_liters} L`} />
              <TripMetricTile label="Remaining" value={`${summary.total_remaining_for_trip_liters} L`} />
              <TripMetricTile label="Truck current" value={`${summary.total_truck_current_liters} L`} />
            </TripMetricGrid>
            {summary.assignments.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 text-left text-xs font-medium text-ink-500">
                      <th className="pb-2 pr-4">Vehicle</th>
                      <th className="pb-2 pr-4">Driver</th>
                      <th className="pb-2 pr-4">Issued</th>
                      <th className="pb-2 pr-4">Consumed</th>
                      <th className="pb-2 pr-4">Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.assignments.map((a) => (
                      <tr key={a.assignment_id} className="border-b border-ink-100 last:border-0">
                        <td className="py-2.5 pr-4 font-medium">
                          <Link href={`/trips/${trip.id}/assignments/${a.assignment_id}`} className="text-brand-600 hover:text-brand-700">
                            {a.vehicle_plate}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-4">{a.driver_name}</td>
                        <td className="py-2.5 pr-4">{a.total_issued_liters} L</td>
                        <td className="py-2.5 pr-4">{a.consumed_liters} L</td>
                        <td className="py-2.5 pr-4">{a.remaining_for_trip_liters} L</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-400">No fuel data available.</p>
        )}
      </TripDetailSection>

      {activeAssignments.map((assignment) => {
        const rows = checkpointsByAssignment.get(assignment.id) ?? [];
        return (
          <TripDetailSection
            key={assignment.id}
            title={assignment.truck_unit_display || assignment.vehicle_name}
            subtitle={`${assignment.driver_name} · consumption checkpoints`}
            icon={<IconTruck className="h-5 w-5" />}
            noPadding
          >
            <TripDataTable
              columns={CHECKPOINT_COLUMNS}
              empty={rows.length === 0 ? "No consumption checkpoints for this truck yet." : undefined}
            >
              {rows.map((c) => (
                <TripTableRow key={c.id}>
                  <TripTableCell className="font-medium text-ink-800">
                    {c.from_location_name} → {c.to_location_name}
                  </TripTableCell>
                  <TripTableCell>{formatDate(c.checkpoint_date)}</TripTableCell>
                  <TripTableCell>{c.from_odometer_reading ?? "—"}</TripTableCell>
                  <TripTableCell>{c.to_odometer_reading ?? "—"}</TripTableCell>
                  <TripTableCell>{c.fuel_consumed_liters ? `${c.fuel_consumed_liters} L` : "—"}</TripTableCell>
                  <TripTableCell align="right">
                    <RowActionButton onClick={() => setEditCheckpoint(c)}>Update odometer</RowActionButton>
                  </TripTableCell>
                </TripTableRow>
              ))}
            </TripDataTable>
          </TripDetailSection>
        );
      })}

      {activeAssignments.length === 0 && (
        <TripDetailSection title="Consumption checkpoints" subtitle="Assign trucks before recording odometer checkpoints" icon={<IconFuel className="h-5 w-5" />}>
          <p className="text-sm text-ink-500">No truck assignments on this trip yet.</p>
        </TripDetailSection>
      )}

      <TripDetailSection
        title="Fuel orders"
        subtitle="Issued orders linked to this trip"
        icon={<IconFuel className="h-5 w-5" />}
        noPadding
      >
        <TripDataTable
          columns={ORDER_COLUMNS}
          loading={loading && fuelOrders.length === 0}
          empty={!loading && fuelOrders.length === 0 ? "No fuel orders logged for this trip." : undefined}
        >
          {fuelOrders.map((f) => (
            <TripTableRow key={f.id}>
              <TripTableCell className="font-medium text-ink-800">
                <Link href={`/fuel/${f.id}`} className="text-brand-600 hover:text-brand-700">{f.order_number}</Link>
              </TripTableCell>
              <TripTableCell>{f.liters_issued} L</TripTableCell>
              <TripTableCell align="right">{money(f.total_cost)}</TripTableCell>
              <TripTableCell><FuelStatusPill status={f.order_status} /></TripTableCell>
              <TripTableCell className="whitespace-nowrap">{formatDate(f.created_at)}</TripTableCell>
            </TripTableRow>
          ))}
        </TripDataTable>
      </TripDetailSection>

      <CheckpointModal
        checkpoint={editCheckpoint}
        onClose={() => setEditCheckpoint(null)}
        onDone={() => { setEditCheckpoint(null); load(); }}
      />
      <RecordCheckpointModal
        open={recordOpen}
        trip={trip}
        assignments={activeAssignments}
        onClose={() => setRecordOpen(false)}
        onDone={() => { setRecordOpen(false); load(); }}
      />
      <AttributeBalanceModal
        open={attributeOpen}
        trip={trip}
        assignments={activeAssignments}
        onClose={() => setAttributeOpen(false)}
        onDone={() => { setAttributeOpen(false); load(); }}
      />
    </div>
  );
}

function CheckpointModal({ checkpoint, onClose, onDone }: {
  checkpoint: FuelConsumptionCheckpoint | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [fromOdo, setFromOdo] = useState("");
  const [toOdo, setToOdo] = useState("");
  const [checkpointDate, setCheckpointDate] = useState("");
  const [ratioOverride, setRatioOverride] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!checkpoint) return;
    setFromOdo(checkpoint.from_odometer_reading ?? "");
    setToOdo(checkpoint.to_odometer_reading ?? "");
    setCheckpointDate(checkpoint.checkpoint_date?.slice(0, 10) ?? "");
    setRatioOverride(checkpoint.fuel_ratio_override ?? "");
    setNotes(checkpoint.notes ?? "");
    setError(null);
  }, [checkpoint]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkpoint) return;
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/api/v1/fuel-consumption-checkpoints/${checkpoint.id}/`, {
        from_odometer_reading: fromOdo || null,
        to_odometer_reading: toOdo || null,
        checkpoint_date: checkpointDate || null,
        fuel_ratio_override: ratioOverride || null,
        notes,
      });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? err.response?.data?.to_odometer_reading?.[0] ?? "Couldn't update checkpoint.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!checkpoint} onClose={onClose} title="Update consumption checkpoint"
      subtitle={checkpoint ? `${checkpoint.from_location_name} → ${checkpoint.to_location_name} · ${checkpoint.vehicle_plate}` : undefined}>
      {checkpoint && (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="From odometer" placeholder="e.g. 125000" type="number" value={fromOdo} onChange={(e) => setFromOdo(e.target.value)} />
            <Field label="To odometer" placeholder="e.g. 125480" type="number" value={toOdo} onChange={(e) => setToOdo(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Checkpoint date" type="date" value={checkpointDate} onChange={(e) => setCheckpointDate(e.target.value)} />
            <Field label="Fuel ratio override" placeholder="e.g. 3.5" type="number" step="0.01" value={ratioOverride} onChange={(e) => setRatioOverride(e.target.value)} hint="Leave blank to use the segment ratio" />
          </div>
          <Field label="Notes" placeholder="Add a note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          {error && <p className="text-sm text-error-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function RecordCheckpointModal({ open, trip, assignments, onClose, onDone }: {
  open: boolean;
  trip: Trip;
  assignments: TruckAssignment[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [segments, setSegments] = useState<FuelCheckpointSegment[]>([]);
  const [fuelCheckpoint, setFuelCheckpoint] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [fromOdo, setFromOdo] = useState("");
  const [checkpointDate, setCheckpointDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFuelCheckpoint("");
    setAssignmentId("");
    setFromOdo("");
    setCheckpointDate("");
    setNotes("");
    setError(null);
    fetchAllListItems<FuelCheckpointSegment>("/api/v1/fuel-checkpoints/")
      .then(setSegments)
      .catch(() => setSegments([]));
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!fuelCheckpoint) { setError("Select a route segment."); return; }
    setSaving(true);
    setError(null);
    try {
      if (assignmentId) {
        await api.post("/api/v1/fuel-consumption-checkpoints/", {
          truck_assignment: assignmentId,
          fuel_checkpoint: fuelCheckpoint,
          from_odometer_reading: fromOdo || null,
          checkpoint_date: checkpointDate || null,
          notes,
        });
      } else {
        const res = await api.post("/api/v1/fuel-consumption-checkpoints/bulk-create-for-trip/", {
          trip: trip.id,
          fuel_checkpoint: fuelCheckpoint,
          checkpoint_date: checkpointDate || null,
          notes,
        });
        if (Array.isArray(res.data) && res.data.length === 0) {
          setError("No checkpoints created. The first checkpoint on a truck needs a from-odometer — pick a specific truck.");
          setSaving(false);
          return;
        }
      }
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't record checkpoint.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Record checkpoint"
      subtitle="Add a consumption checkpoint for one truck or every active assignment.">
      <form onSubmit={submit} className="space-y-4">
        <Select label="Route segment *" value={fuelCheckpoint} onChange={(e) => setFuelCheckpoint(e.target.value)}>
          <option value="">Select segment…</option>
          {segments.map((s) => (
            <option key={s.id} value={s.id}>
              {s.from_location_name} → {s.to_location_name} · {s.truck_type} · {s.fuel_ratio} L/km
            </option>
          ))}
        </Select>
        <Select label="Apply to" value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)}>
          <option value="">All active trucks</option>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>{a.truck_unit_display || a.vehicle_name} · {a.driver_name}</option>
          ))}
        </Select>
        {assignmentId && (
          <Field label="From odometer" placeholder="e.g. 125000" type="number" value={fromOdo} onChange={(e) => setFromOdo(e.target.value)} hint="Required for the first checkpoint on this truck" />
        )}
        <Field label="Checkpoint date" type="date" value={checkpointDate} onChange={(e) => setCheckpointDate(e.target.value)} />
        <TextArea label="Notes" placeholder="Add a note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Record</Button>
        </div>
      </form>
    </Modal>
  );
}

function AttributeBalanceModal({ open, trip, assignments, onClose, onDone }: {
  open: boolean;
  trip: Trip;
  assignments: TruckAssignment[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [assignmentId, setAssignmentId] = useState("");
  const [liters, setLiters] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAssignmentId(assignments[0]?.id ?? "");
    setLiters("");
    setNotes("");
    setError(null);
  }, [open, assignments]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await api.post(`/api/v1/trips/${trip.id}/attribute-fuel-balance/`, {
        assignment: assignmentId || undefined,
        liters: liters || undefined,
        notes,
      });
      if (res.data?.detail === "Nothing to attribute.") {
        setError("Nothing to attribute for this truck.");
        setSaving(false);
        return;
      }
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't attribute balance.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Attribute carry-over balance"
      subtitle="Apply remaining truck fuel to this trip for one assignment.">
      <form onSubmit={submit} className="space-y-4">
        <Select label="Truck assignment *" value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)}>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>{a.truck_unit_display || a.vehicle_name} · {a.driver_name}</option>
          ))}
        </Select>
        <Field label="Liters (optional)" placeholder="0.00" type="number" step="0.01" value={liters} onChange={(e) => setLiters(e.target.value)} hint="Leave blank to attribute the truck’s current balance" />
        <TextArea label="Notes" placeholder="Add a note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Attribute</Button>
        </div>
      </form>
    </Modal>
  );
}
