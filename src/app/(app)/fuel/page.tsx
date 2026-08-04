"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function FuelOrders() {
  return <ResourcePage title="Fuel orders" subtitle="Fuel issued to the fleet" endpoint="/api/v1/fuel-orders/"
    columns={[
      { key: "order_number", label: "Order #" },
      { key: "liters_requested", label: "Requested (L)" },
      { key: "liters_issued", label: "Issued (L)" },
      { key: "total_cost", label: "Cost", money: true },
      { key: "order_status", label: "Status", badge: true },
    ]}
    formFields={[
      { name: "order_number", label: "Order number", required: true },
      { name: "vehicle", label: "Vehicle", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/vehicles/", labelKey: "name" } },
      { name: "provider", label: "Provider", type: "select", optionsFrom: { endpoint: "/api/v1/providers/", labelKey: "name" } },
      { name: "station", label: "Station", type: "select", optionsFrom: { endpoint: "/api/v1/stations/", labelKey: "name" } },
      { name: "liters_requested", label: "Liters requested", type: "number" },
      { name: "unit_price", label: "Unit price", type: "number" },
    ]} />;
}
