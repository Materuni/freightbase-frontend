"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";

export default function ClearanceFiles() {
  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Link href="/clearance/workflow-types" className="text-sm font-semibold text-brand-600 hover:underline">
          Manage workflow types →
        </Link>
      </div>
      <ResourcePage title="Clearance files" subtitle="Customs clearance jobs" endpoint="/api/v1/clearance-files/"
        columns={[
          { key: "file_number", label: "File #", render: (r) => (
            <Link href={`/clearance/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.file_number}</Link>
          ) },
          { key: "client_name", label: "Client" },
          { key: "file_type", label: "Type", badge: true },
          { key: "workflow_type_name", label: "Workflow" },
          { key: "current_stage_name", label: "Stage" },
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
        ]}
      />
    </div>
  );
}
