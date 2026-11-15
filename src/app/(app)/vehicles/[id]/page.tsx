"use client";
import { FuelStatusPill } from "@/components/fuel/format";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Card, Badge, PageLoader } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconTruck, IconLayers, IconFuel } from "@/components/icons";

interface Vehicle {
  id: string; name: string; plate_number: string; vehicle_type: string; manufacturer: string;
  model: string; year: number | null; capacity_tons: string | null; operational_status: string; status: string;
}

function money(n: number | string) { return "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

export default function VehicleDetail() {
  const { id } = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [fuelOrders, setFuelOrders] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    api.get(`/api/v1/vehicles/${id}/`).then((r) => setVehicle(r.data)).catch(() => {});
    api.get(`/api/v1/trips/?vehicle=${id}`).then((r) => setTrips(apiList(r.data))).catch(() => setTrips([]));
    api.get(`/api/v1/fuel-orders/?vehicle=${id}`).then((r) => setFuelOrders(apiList(r.data))).catch(() => setFuelOrders([]));
  }, [id]);

  if (!vehicle) return <PageLoader />;

  const totalFuelCost = fuelOrders.reduce((s, f) => s + Number(f.total_cost || 0), 0);
  const totalLiters = fuelOrders.reduce((s, f) => s + Number(f.liters_issued || 0), 0);

  return (
    <div>
      <Link href="/vehicles" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Fleet</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconTruck className="h-3.5 w-3.5 text-brand-500" /> Vehicle
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{vehicle.name}</div>
            <div className="mt-1 text-sm text-ink-500">{vehicle.plate_number}</div>
          </div>
          <Badge value={vehicle.operational_status} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Type</div><Badge value={vehicle.vehicle_type} /></div>
          <div><div className="text-xs text-ink-400">Manufacturer / Model</div><div className="text-sm font-medium text-ink-800">{vehicle.manufacturer || "—"} {vehicle.model}</div></div>
          <div><div className="text-xs text-ink-400">Year</div><div className="text-sm font-medium text-ink-800">{vehicle.year || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Capacity</div><div className="text-sm font-medium text-ink-800">{vehicle.capacity_tons ? `${vehicle.capacity_tons} t` : "—"}</div></div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">Trips</div><div className="text-lg font-bold text-ink-900">{trips.length}</div></div>
          <div><div className="text-xs text-ink-400">Fuel issued</div><div className="text-lg font-bold text-ink-900">{totalLiters.toLocaleString()} L</div></div>
          <div><div className="text-xs text-ink-400">Fuel cost</div><div className="text-lg font-bold text-accent-600">{money(totalFuelCost)}</div></div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconLayers className="h-4 w-4 text-brand-500" /> Trips</h2>
          <div className="space-y-2">
            {trips.length === 0 && <p className="text-sm text-ink-400">No trips yet.</p>}
            {trips.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
                <span className="font-medium text-ink-800">{t.reference}</span>
                <span className="text-ink-500">{t.origin} → {t.destination}</span>
                <Badge value={t.trip_status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconFuel className="h-4 w-4 text-brand-500" /> Fuel orders</h2>
          <div className="space-y-2">
            {fuelOrders.length === 0 && <p className="text-sm text-ink-400">No fuel orders yet.</p>}
            {fuelOrders.slice(0, 8).map((f) => (
              <div key={f.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
                <span className="font-medium text-ink-800">{f.order_number}</span>
                <span className="text-ink-500">{f.liters_issued} L</span>
                <FuelStatusPill status={f.order_status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <DocumentsPanel appLabel="fleet" modelName="vehicle" objectId={vehicle.id} />
      </div>
    </div>
  );
}
