"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function Trips() {
  return <ResourcePage title="Trips" subtitle="Transportation jobs" endpoint="/api/v1/trips/"
    columns={[
      { key: "reference", label: "Reference" },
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
    ]} />;
}
