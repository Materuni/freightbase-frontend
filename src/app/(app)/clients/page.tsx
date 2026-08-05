"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconUsers } from "@/components/icons";

export default function Clients() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Clients" subtitle="Businesses you clear and transport for" endpoint="/api/v1/clients/"
      icon={<IconUsers className="h-5 w-5" />}
      analytics={
        <FeatureAnalytics
          loading={loading}
          tiles={data ? [
            { label: "Total clients", value: data.kpis.clients },
            { label: "Active trips for them", value: data.kpis.active_trips, tone: "brand" },
            { label: "Revenue billed", value: `TZS ${Number(data.kpis.total_billed).toLocaleString()}`, tone: "success" },
            { label: "Outstanding", value: `TZS ${Number(data.kpis.outstanding).toLocaleString()}`, tone: "accent" },
          ] : []}
          breakdown={data ? { title: "By service type", centerLabel: "clients", data: data.client_service_type } : undefined}
        />
      }
      search={{ placeholder: "Search by name, email, phone, TIN…" }}
      quickFilters={[
        { name: "service_type", label: "Service", options: [
          { value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "both", label: "Both" }] },
      ]}
      columns={[
        { key: "name", label: "Name", render: (r) => (
          <Link href={`/clients/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.name}</Link>
        ) },
        { key: "service_type", label: "Service", badge: true },
        { key: "city", label: "City" },
        { key: "phone", label: "Phone" },
        { key: "status", label: "Status", badge: true },
      ]}
      formFields={[
        { name: "name", label: "Client name", required: true },
        { name: "service_type", label: "Service type", type: "select", options: [
          { value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "both", label: "Both" }] },
        { name: "email", label: "Email", type: "text" },
        { name: "phone", label: "Phone" },
        { name: "tin_number", label: "TIN number" },
        { name: "city", label: "City" },
      ]}
    />
  );
}
