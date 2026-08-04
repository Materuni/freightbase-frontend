"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function Vehicles() {
  return <ResourcePage title="Fleet" subtitle="Trucks, trailers and vehicles" endpoint="/api/v1/vehicles/"
    columns={[
      { key: "name", label: "Name" },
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
    ]} />;
}
