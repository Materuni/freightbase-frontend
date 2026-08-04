"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function Clients() {
  return <ResourcePage title="Clients" subtitle="Businesses you clear and transport for" endpoint="/api/v1/clients/"
    columns={[
      { key: "name", label: "Name" },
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
    ]} />;
}
