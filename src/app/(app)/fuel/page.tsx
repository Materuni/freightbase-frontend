"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconFuel } from "@/components/icons";

export default function FuelOrders() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Fuel orders" subtitle="Fuel issued to the fleet" endpoint="/api/v1/fuel-orders/"
      icon={<IconFuel className="h-5 w-5" />}
      persistKey="shehena.fuel.filters.v1"
      analytics={
        <FeatureAnalytics
          loading={loading}
          tiles={data ? [
            { label: "Total orders", value: data.kpis.fuel_orders },
            { label: "Liters issued", value: `${Number(data.kpis.fuel_liters).toLocaleString()} L`, tone: "brand" },
            { label: "Total spend", value: `TZS ${Number(data.kpis.fuel_cost).toLocaleString()}`, tone: "accent" },
            { label: "Issued orders", value: data.fuel_order_status.find((s: any) => s.label === "issued")?.value ?? 0, tone: "success" },
          ] : []}
          breakdown={data ? { title: "By status", centerLabel: "orders", data: data.fuel_order_status } : undefined}
        />
      }
      search={{ placeholder: "Search by order number…" }}
      tabs={[
        { key: "all", label: "All" },
        { key: "requested", label: "Requested", filters: { order_status: "requested" } },
        { key: "approved", label: "Approved", filters: { order_status: "approved" } },
        { key: "issued", label: "Issued", filters: { order_status: "issued" } },
        { key: "rejected", label: "Rejected", filters: { order_status: "rejected" } },
      ]}
      quickFilters={[
          {
            type: "searchable", name: "vehicle", label: "Vehicle", placeholder: "Type a plate or name…",
            endpoint: "/api/v1/vehicles/", minSearchLength: 1,
            mapItem: (v: { id: string; name: string; plate_number?: string }) => ({
              value: v.id, label: v.plate_number ? `${v.name} (${v.plate_number})` : v.name,
            }),
          },
          {
            type: "searchable", name: "provider", label: "Provider", placeholder: "Type a provider name…",
            endpoint: "/api/v1/providers/", minSearchLength: 1,
            mapItem: (p: { id: string; name: string }) => ({ value: p.id, label: p.name }),
          },
          {
            type: "searchable", name: "trip", label: "Trip", placeholder: "Type a trip reference…",
            endpoint: "/api/v1/trips/", minSearchLength: 1,
            mapItem: (t: { id: string; reference: string }) => ({ value: t.id, label: t.reference }),
          },
        ]}
      columns={[
        { key: "order_number", label: "Order number", render: (r) => (
          <Link href={`/fuel/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{r.order_number}</Link>
        ) },
        { key: "provider_name", label: "Provider" },
        { key: "liters_requested", label: "Liters" },
        { key: "total_cost", label: "Cost", money: true },
        { key: "order_status", label: "Status", badge: true },
        { key: "created_at", label: "Created", render: (r) => r.created_at ? <span className="font-medium tabular-nums text-ink-800">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</span> : "—" },
      ]}
      formFields={[
        { name: "order_number", label: "Order number", required: true },
        { name: "vehicle", label: "Vehicle", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/vehicles/", labelKey: "name" } },
        { name: "provider", label: "Provider", type: "select", optionsFrom: { endpoint: "/api/v1/providers/", labelKey: "name" } },
        { name: "station", label: "Station", type: "select", optionsFrom: { endpoint: "/api/v1/stations/", labelKey: "name" } },
        { name: "liters_requested", label: "Liters requested", type: "number" },
        { name: "unit_price", label: "Unit price", type: "number" },
      ]}
    />
  );
}
