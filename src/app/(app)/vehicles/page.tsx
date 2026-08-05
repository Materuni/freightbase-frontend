"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconTruck } from "@/components/icons";

export default function Vehicles() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Fleet" subtitle="Trucks, trailers and vehicles" endpoint="/api/v1/vehicles/"
      icon={<IconTruck className="h-5 w-5" />}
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
      quickFilters={[
        { name: "operational_status", label: "Status", options: [
          { value: "available", label: "Available" }, { value: "assigned", label: "Assigned" }, { value: "on_trip", label: "On Trip" },
          { value: "maintenance", label: "Maintenance" }, { value: "out_of_service", label: "Out of Service" }] },
        { name: "vehicle_type", label: "Type", options: [
          { value: "truck", label: "Truck" }, { value: "trailer", label: "Trailer" }, { value: "fuso", label: "Fuso" },
          { value: "pickup", label: "Pickup" }, { value: "van", label: "Van" }, { value: "other", label: "Other" }] },
      ]}
      columns={[
        { key: "name", label: "Name", render: (r) => (
          <Link href={`/vehicles/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.name}</Link>
        ) },
        { key: "plate_number", label: "Plate" },
        { key: "vehicle_type", label: "Type", badge: true },
        { key: "capacity_tons", label: "Capacity (t)" },
        { key: "operational_status", label: "Status", badge: true },
      ]}
      formFields={[
        { name: "name", label: "Vehicle name", required: true },
        { name: "plate_number", label: "Plate number", required: true },
        { name: "vehicle_type", label: "Type", type: "select", required: true, options: [
          { value: "truck", label: "Truck" }, { value: "trailer", label: "Trailer" }, { value: "fuso", label: "Fuso" },
          { value: "pickup", label: "Pickup" }, { value: "van", label: "Van" }, { value: "other", label: "Other" }] },
        { name: "manufacturer", label: "Manufacturer" },
        { name: "model", label: "Model" },
        { name: "year", label: "Year", type: "number" },
        { name: "capacity_tons", label: "Capacity (tons)", type: "number" },
      ]}
    />
  );
}
