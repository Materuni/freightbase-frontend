"use client";
import { useState } from "react";
import { ResourcePage } from "@/components/ResourcePage";
import { DriverFormModal } from "@/components/fleet/DriverFormModal";
import { IconUsers } from "@/components/icons";

export default function Drivers() {
  const [createOpen, setCreateOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <ResourcePage
        key={reloadKey}
        title="Drivers"
        subtitle="People who run your trucks"
        endpoint="/api/v1/drivers/"
        icon={<IconUsers className="h-5 w-5" />}
        onNewClick={() => setCreateOpen(true)}
        persistKey="shehena.drivers.filters.v1"
        search={{ placeholder: "Search by name, license, phone…" }}
        tabs={[
          { key: "all", label: "All" },
          { key: "available", label: "Available", filters: { driver_status: "available" } },
          { key: "assigned", label: "Assigned", filters: { driver_status: "assigned" } },
          { key: "on_trip", label: "On trip", filters: { driver_status: "on_trip" } },
        ]}
        quickFilters={[
          { name: "status", label: "Record status", options: [
            { value: "active", label: "Active" },
            { value: "draft", label: "Draft" },
            { value: "suspended", label: "Suspended" },
          ] },
        ]}
        columns={[
          { key: "full_name", label: "Driver" },
          { key: "phone", label: "Phone" },
          { key: "license_number", label: "License" },
          { key: "driver_status", label: "Status", badge: true },
        ]}
        formFields={[]}
      />

      <DriverFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => setReloadKey((k) => k + 1)}
      />
    </>
  );
}
