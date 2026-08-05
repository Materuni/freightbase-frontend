"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconLayers } from "@/components/icons";

export default function Trips() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Trips" subtitle="Transportation jobs" endpoint="/api/v1/trips/"
      icon={<IconLayers className="h-5 w-5" />}
      analytics={
        <FeatureAnalytics
          loading={loading}
          tiles={data ? [
            { label: "Total trips", value: data.kpis.trips },
            { label: "In transit", value: data.kpis.active_trips, tone: "brand" },
            { label: "Completed", value: data.trip_status.find((s: any) => s.label === "completed")?.value ?? 0, tone: "success" },
            { label: "Cancelled", value: data.trip_status.find((s: any) => s.label === "cancelled")?.value ?? 0, tone: "accent" },
          ] : []}
          breakdown={data ? { title: "By status", centerLabel: "trips", data: data.trip_status } : undefined}
        />
      }
      search={{ placeholder: "Search by reference, origin, destination…" }}
      quickFilters={[
        { name: "trip_status", label: "Status", options: [
          { value: "planned", label: "Planned" }, { value: "assigned", label: "Assigned" }, { value: "in_transit", label: "In Transit" },
          { value: "delivered", label: "Delivered" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }] },
        { name: "direction", label: "Direction", options: [
          { value: "import", label: "Import" }, { value: "export", label: "Export" }, { value: "domestic", label: "Domestic" }] },
      ]}
      columns={[
        { key: "reference", label: "Reference", render: (r) => (
          <Link href={`/trips/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.reference}</Link>
        ) },
        { key: "origin", label: "Origin" },
        { key: "destination", label: "Destination" },
        { key: "trip_status", label: "Status", badge: true },
        { key: "quotation_amount", label: "Quotation", money: true },
      ]}
      formFields={[
        { name: "reference", label: "Trip reference", required: true },
        { name: "client", label: "Client", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name" } },
        { name: "vehicle", label: "Vehicle", type: "select", optionsFrom: { endpoint: "/api/v1/vehicles/", labelKey: "name" } },
        { name: "driver", label: "Driver", type: "select", optionsFrom: { endpoint: "/api/v1/drivers/", labelKey: "full_name" } },
        { name: "origin", label: "Origin", required: true },
        { name: "destination", label: "Destination", required: true },
        { name: "direction", label: "Direction", type: "select", options: [
          { value: "import", label: "Import" }, { value: "export", label: "Export" }, { value: "domestic", label: "Domestic" }] },
        { name: "departure_date", label: "Departure date", type: "date" },
        { name: "quotation_amount", label: "Quotation amount", type: "number" },
      ]}
    />
  );
}
