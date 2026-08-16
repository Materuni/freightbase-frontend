"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconLayers } from "@/components/icons";
import { formatDate } from "@/components/trips/formatters";
import { money } from "@/components/trips/money";

export default function Trips() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Trips"
      subtitle="Transportation jobs"
      endpoint="/api/v1/trips/"
      icon={<IconLayers className="h-5 w-5" />}
      createHref="/trips/create"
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
          { value: "planned", label: "Planned" },
          { value: "in_transit", label: "In Transit" },
          { value: "delivered", label: "Delivered" },
          { value: "returning", label: "Returning" },
          { value: "completed", label: "Completed" },
          { value: "cancelled", label: "Cancelled" },
        ] },
        { name: "direction", label: "Direction", options: [
          { value: "go", label: "Go" },
          { value: "return", label: "Return" },
        ] },
      ]}
      columns={[
        { key: "reference", label: "Reference", render: (r) => (
          <Link href={`/trips/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.reference}</Link>
        ) },
        { key: "client_name", label: "Client" },
        { key: "origin", label: "Origin" },
        { key: "destination", label: "Destination" },
        { key: "departure_date", label: "Departure", render: (r) => formatDate(r.departure_date) },
        { key: "trip_status", label: "Status", badge: true },
        { key: "quotation_amount", label: "Quotation", render: (r) => money(r.quotation_amount, r.currency) },
      ]}
      formFields={[]}
    />
  );
}
