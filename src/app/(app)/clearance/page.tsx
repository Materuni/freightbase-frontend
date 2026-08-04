"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function ClearanceFiles() {
  return <ResourcePage title="Clearance files" subtitle="Customs clearance jobs" endpoint="/api/v1/clearance-files/"
    columns={[
      { key: "file_number", label: "File #" },
      { key: "file_type", label: "Type", badge: true },
      { key: "bl_number", label: "BL number" },
      { key: "priority", label: "Priority", badge: true },
      { key: "file_status", label: "Status", badge: true },
    ]}
    formFields={[
      { name: "file_number", label: "File number", required: true },
      { name: "client", label: "Client", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name" } },
      { name: "file_type", label: "File type", type: "select", required: true, options: [
        { value: "import", label: "Import" }, { value: "export", label: "Export" }, { value: "exbond", label: "Ex-bond" },
        { value: "transit", label: "Transit" }, { value: "bond", label: "Bond" }] },
      { name: "bl_number", label: "Bill of lading #" },
      { name: "origin", label: "Origin" },
      { name: "destination", label: "Destination" },
      { name: "priority", label: "Priority", type: "select", options: [
        { value: "standard", label: "Standard" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }] },
    ]} />;
}
