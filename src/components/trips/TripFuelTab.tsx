"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { IconFuel } from "@/components/icons";
import type { FuelConsumptionCheckpoint, FuelOrder, FuelSummary, Trip } from "./types";
import { formatDate } from "./formatters";
import { money } from "./money";

export function TripFuelTab({ trip }: { trip: Trip }) {
  const [summary, setSummary] = useState<FuelSummary | null>(null);
  const [fuelOrders, setFuelOrders] = useState<FuelOrder[]>([]);
  const [checkpoints, setCheckpoints] = useState<FuelConsumptionCheckpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [editCheckpoint, setEditCheckpoint] = useState<FuelConsumptionCheckpoint | null>(null);
  const [attributing, setAttributing] = useState(false);

  const load = () => {
    setLoading(true);
    api.get(`/api/v1/truck-assignments/?trip=${trip.id}`)
      .then(async (r) => {
        const rows = r.data.results ?? r.data;
        const checkpointLists = await Promise.all(
          rows.map((a: { id: string }) =>
            api.get(`/api/v1/fuel-consumption-checkpoints/?truck_assignment=${a.id}`)
              .then((res) => res.data.results ?? res.data)
              .catch(() => []),
          ),
        );
        setCheckpoints(checkpointLists.flat());
      })
      .catch(() => setCheckpoints([]));

    Promise.all([
      api.get(`/api/v1/trips/${trip.id}/fuel-summary/`).then((r) => setSummary(r.data)).catch(() => setSummary(null)),
      api.get(`/api/v1/fuel-orders/?trip=${trip.id}`).then((r) => setFuelOrders(r.data.results ?? r.data)).catch(() => setFuelOrders([])),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [trip.id]);

  async function attributeBalance() {
    setAttributing(true);
    try {
      await api.post(`/api/v1/trips/${trip.id}/attribute-fuel-balance/`, {});
      load();
    } finally {
      setAttributing(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-ink-900">
              <IconFuel className="h-4 w-4 text-brand-500" /> Fuel summary
            </h2>
            <p className="text-sm text-ink-500">Issued, consumed, and remaining fuel across all truck assignments.</p>
          </div>
          {trip.trip_status === "planned" && (
            <Button variant="ghost" loading={attributing} onClick={attributeBalance}>
              Attribute carry-over balance
            </Button>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-ink-400">Loading…</p>
        ) : summary ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <SummaryTile label="From orders" value={`${summary.total_from_orders_liters} L`} />
              <SummaryTile label="From balance" value={`${summary.total_from_balance_liters} L`} />
              <SummaryTile label="Total issued" value={`${summary.total_total_issued_liters} L`} tone="brand" />
              <SummaryTile label="Consumed" value={`${summary.total_consumed_liters} L`} />
              <SummaryTile label="Remaining" value={`${summary.total_remaining_for_trip_liters} L`} />
              <SummaryTile label="Truck current" value={`${summary.total_truck_current_liters} L`} />
            </div>

            {summary.assignments.length > 0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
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
                        <td className="py-2.5 pr-4 font-medium">{a.vehicle_plate}</td>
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
      </Card>

      <Card className="p-6">
        <h2 className="mb-3 font-semibold text-ink-900">Fuel orders</h2>
        <div className="space-y-2">
          {fuelOrders.length === 0 && <p className="text-sm text-ink-400">No fuel orders logged for this trip.</p>}
          {fuelOrders.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-4 py-3 text-sm">
              <span className="font-medium text-ink-800">{f.order_number}</span>
              <span className="text-ink-500">{f.liters_issued} L · {money(f.total_cost)}</span>
              <Badge value={f.order_status} />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 font-semibold text-ink-900">Consumption checkpoints</h2>
        <p className="mb-4 text-sm text-ink-500">Odometer readings between fuel checkpoint cities — required before trip completion.</p>
        <div className="space-y-2">
          {checkpoints.length === 0 && <p className="text-sm text-ink-400">No consumption checkpoints on this trip.</p>}
          {checkpoints.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-100 px-4 py-3 text-sm">
              <div>
                <div className="font-medium text-ink-800">{c.from_location_name} → {c.to_location_name}</div>
                <div className="text-xs text-ink-500">{c.vehicle_plate} · {formatDate(c.checkpoint_date)}</div>
              </div>
              <div className="text-ink-600">
                Odo: {c.from_odometer_reading ?? "—"} → {c.to_odometer_reading ?? "—"}
                {c.fuel_consumed_liters && ` · ${c.fuel_consumed_liters} L consumed`}
              </div>
              <RowActionButton onClick={() => setEditCheckpoint(c)}>Update odometer</RowActionButton>
            </div>
          ))}
        </div>
      </Card>

      <CheckpointModal
        checkpoint={editCheckpoint}
        onClose={() => setEditCheckpoint(null)}
        onDone={() => { setEditCheckpoint(null); load(); }}
      />
    </div>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string; tone?: "brand" }) {
  return (
    <div className="rounded-xl bg-ink-50 px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</div>
      <div className={`mt-0.5 text-sm font-bold ${tone === "brand" ? "text-brand-700" : "text-ink-900"}`}>{value}</div>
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
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!checkpoint) return;
    setFromOdo(checkpoint.from_odometer_reading ?? "");
    setToOdo(checkpoint.to_odometer_reading ?? "");
    setCheckpointDate(checkpoint.checkpoint_date?.slice(0, 10) ?? "");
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
        notes,
      });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't update checkpoint.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!checkpoint} onClose={onClose} title="Update consumption checkpoint">
      {checkpoint && (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-ink-600">{checkpoint.from_location_name} → {checkpoint.to_location_name} · {checkpoint.vehicle_plate}</p>
          <div className="grid grid-cols-2 gap-4">
            <Field label="From odometer" type="number" value={fromOdo} onChange={(e) => setFromOdo(e.target.value)} />
            <Field label="To odometer" type="number" value={toOdo} onChange={(e) => setToOdo(e.target.value)} />
          </div>
          <Field label="Checkpoint date" type="date" value={checkpointDate} onChange={(e) => setCheckpointDate(e.target.value)} />
          <Field label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
