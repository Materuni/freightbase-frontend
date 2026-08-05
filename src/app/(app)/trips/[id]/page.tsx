"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, Badge } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconLayers, IconTruck, IconUsers, IconFuel } from "@/components/icons";

interface Trip {
  id: string; reference: string; client_name: string; vehicle_name: string; driver_name: string;
  origin: string; destination: string; direction: string; departure_date: string | null;
  expected_return_date: string | null; trip_status: string; quotation_amount: string; currency: string;
}

function money(n: number | string, currency = "TZS") { return `${currency} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`; }

export default function TripDetail() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [fuelOrders, setFuelOrders] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    api.get(`/api/v1/trips/${id}/`).then((r) => setTrip(r.data)).catch(() => {});
    api.get(`/api/v1/fuel-orders/?trip=${id}`).then((r) => setFuelOrders(r.data.results ?? r.data)).catch(() => {});
  }, [id]);

  if (!trip) return <div className="text-sm text-ink-400">Loading…</div>;

  return (
    <div>
      <Link href="/trips" className="text-sm font-semibold text-brand-600 hover:underline">← Trips</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconLayers className="h-3.5 w-3.5 text-brand-500" /> Trip
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{trip.reference}</div>
            <div className="mt-1 text-sm text-ink-500">{trip.client_name}</div>
          </div>
          <Badge value={trip.trip_status} />
        </div>
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-ink-50 px-4 py-3">
          <span className="text-sm font-semibold text-ink-800">{trip.origin}</span>
          <span className="text-ink-400">→</span>
          <span className="text-sm font-semibold text-ink-800">{trip.destination}</span>
          <span className="ml-auto"><Badge value={trip.direction} /></span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="flex items-center gap-1 text-xs text-ink-400"><IconTruck className="h-3.5 w-3.5" /> Vehicle</div><div className="text-sm font-medium text-ink-800">{trip.vehicle_name || "Unassigned"}</div></div>
          <div><div className="flex items-center gap-1 text-xs text-ink-400"><IconUsers className="h-3.5 w-3.5" /> Driver</div><div className="text-sm font-medium text-ink-800">{trip.driver_name || "Unassigned"}</div></div>
          <div><div className="text-xs text-ink-400">Departure</div><div className="text-sm font-medium text-ink-800">{trip.departure_date || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Expected return</div><div className="text-sm font-medium text-ink-800">{trip.expected_return_date || "—"}</div></div>
        </div>
        <div className="mt-4 border-t border-ink-100 pt-4">
          <div className="text-xs text-ink-400">Quotation</div>
          <div className="text-lg font-bold text-ink-900">{money(trip.quotation_amount, trip.currency)}</div>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconFuel className="h-4 w-4 text-brand-500" /> Fuel orders on this trip</h2>
        <div className="space-y-2">
          {fuelOrders.length === 0 && <p className="text-sm text-ink-400">No fuel orders logged for this trip.</p>}
          {fuelOrders.map((f) => (
            <div key={f.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
              <span className="font-medium text-ink-800">{f.order_number}</span>
              <span className="text-ink-500">{f.liters_issued} L · {money(f.total_cost)}</span>
              <Badge value={f.order_status} />
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6">
        <DocumentsPanel appLabel="operations" modelName="trip" objectId={trip.id} />
      </div>
    </div>
  );
}
