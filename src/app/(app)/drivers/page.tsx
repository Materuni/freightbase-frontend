"use client";
import { ResourcePage } from "@/components/ResourcePage";
import { IconUsers } from "@/components/icons";

export default function Drivers() {
  return (
    <ResourcePage
      title="Drivers" subtitle="People who run your trucks" endpoint="/api/v1/drivers/"
      icon={<IconUsers className="h-5 w-5" />}
      search={{ placeholder: "Search by name, license, phone…" }}
      quickFilters={[
        { name: "driver_status", label: "Status", options: [
          { value: "available", label: "Available" },
          { value: "assigned", label: "Assigned" },
          { value: "on_trip", label: "On trip" },
        ] },
      ]}
      columns={[
        { key: "full_name", label: "Driver" },
        { key: "phone", label: "Phone" },
        { key: "license_number", label: "License" },
        { key: "driver_status", label: "Status", badge: true },
      ]}
      formFields={[
        { name: "full_name", label: "Full name", required: true },
        { name: "phone", label: "Phone" },
        { name: "license_number", label: "License number" },
        { name: "license_issued_date", label: "License issued", type: "date" },
        { name: "license_expiry_date", label: "License expiry", type: "date" },
        { name: "assigned_vehicle", label: "Assigned vehicle", type: "select",
          optionsFrom: { endpoint: "/api/v1/vehicles/", labelKey: "name" } },
      ]}
    />
  );
}
