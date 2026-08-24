"use client";
import { useState } from "react";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { VehicleFormModal } from "@/components/fleet/VehicleFormModal";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconTruck } from "@/components/icons";

export default function Vehicles() {
  const { data, loading } = useAnalytics();
  const [createOpen, setCreateOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <ResourcePage
        key={reloadKey}
        title="Vehicles"
        subtitle="Trucks, trailers and other vehicles"
        endpoint="/api/v1/vehicles/"
        icon={<IconTruck className="h-5 w-5" />}
        onNewClick={() => setCreateOpen(true)}
        persistKey="shehena.vehicles.filters.v1"
        analytics={
          <FeatureAnalytics
            loading={loading}
            tiles={data ? [
              { label: "Total vehicles", value: data.kpis.vehicles },
              { label: "Available", value: data.kpis.fleet_available, tone: "success" },
              { label: "Fuel issued", value: `${Number(data.kpis.fuel_liters).toLocaleString()} L`, tone: "brand" },
              { label: "Fuel spend", value: `TZS ${Number(data.kpis.fuel_cost).toLocaleString()}`, tone: "accent" },
            ] : []}
            breakdown={data ? { title: "By operational status", centerLabel: "vehicles", data: data.fleet_status } : undefined}
          />
        }
        search={{ placeholder: "Search by name, plate, manufacturer…" }}
        tabs={[
          { key: "all", label: "All" },
          { key: "available", label: "Available", filters: { operational_status: "available" } },
          { key: "assigned", label: "Assigned", filters: { operational_status: "assigned" } },
          { key: "on_trip", label: "On Trip", filters: { operational_status: "on_trip" } },
          { key: "maintenance", label: "Maintenance", filters: { operational_status: "maintenance" } },
          { key: "out_of_service", label: "Out of Service", filters: { operational_status: "out_of_service" } },
          { key: "trucks", label: "Trucks", filters: { vehicle_type: "truck" } },
          { key: "trailers", label: "Trailers", filters: { vehicle_type: "trailer" } },
        ]}
        quickFilters={[
          { name: "vehicle_type", label: "Type", options: [
            { value: "fuso", label: "Fuso" }, { value: "pickup", label: "Pickup" },
            { value: "van", label: "Van" }, { value: "other", label: "Other" }] },
        ]}
        columns={[
          { key: "name", label: "Vehicle", render: (r) => (
            <Link href={`/vehicles/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{r.name}</Link>
          ) },
          { key: "plate_number", label: "Plate number" },
          { key: "vehicle_type", label: "Type", badge: true },
          { key: "operational_status", label: "Status", badge: true },
        ]}
        formFields={[]}
      />

      <VehicleFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => setReloadKey((k) => k + 1)}
      />
    </>
  );
}
