"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, Badge } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconFuel } from "@/components/icons";

interface FuelOrder {
  id: string; order_number: string; vehicle_name: string; provider_name: string; station_name: string;
  liters_requested: string; liters_issued: string; unit_price: string; total_cost: string; order_status: string;
}

function money(n: number | string) { return "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

export default function FuelOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<FuelOrder | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get(`/api/v1/fuel-orders/${id}/`).then((r) => setOrder(r.data)).catch(() => {});
  }, [id]);

  if (!order) return <div className="text-sm text-ink-400">Loading…</div>;

  return (
    <div>
      <Link href="/fuel" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Fuel orders</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconFuel className="h-3.5 w-3.5 text-brand-500" /> Fuel order
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{order.order_number}</div>
            <div className="mt-1 text-sm text-ink-500">{order.vehicle_name}</div>
          </div>
          <Badge value={order.order_status} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Provider</div><div className="text-sm font-medium text-ink-800">{order.provider_name || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Station</div><div className="text-sm font-medium text-ink-800">{order.station_name || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Requested</div><div className="text-sm font-medium text-ink-800">{order.liters_requested} L</div></div>
          <div><div className="text-xs text-ink-400">Issued</div><div className="text-sm font-medium text-ink-800">{order.liters_issued} L</div></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">Unit price</div><div className="text-lg font-bold text-ink-900">{money(order.unit_price)}</div></div>
          <div><div className="text-xs text-ink-400">Total cost</div><div className="text-lg font-bold text-accent-600">{money(order.total_cost)}</div></div>
        </div>
      </Card>

      <DocumentsPanel appLabel="fuel" modelName="fuelorder" objectId={order.id} />
    </div>
  );
}
