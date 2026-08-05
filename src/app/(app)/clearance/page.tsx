"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconFile } from "@/components/icons";

export default function ClearanceFiles() {
  const { data, loading } = useAnalytics();

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Link href="/clearance/workflow-types" className="text-sm font-semibold text-brand-600 hover:underline">
          Manage workflow types →
        </Link>
      </div>
      <ResourcePage title="Clearance files" subtitle="Customs clearance jobs" endpoint="/api/v1/clearance-files/"
        icon={<IconFile className="h-5 w-5" />}
        analytics={
          <FeatureAnalytics
            loading={loading}
            tiles={data ? [
              { label: "Total files", value: data.kpis.clearance_files },
              { label: "Closed", value: data.clearance_status.find((s: any) => s.label === "closed")?.value ?? 0, tone: "success" },
              { label: "Under finance", value: data.clearance_status.find((s: any) => s.label === "under_finance")?.value ?? 0, tone: "brand" },
              { label: "Pending", value: data.clearance_status.find((s: any) => s.label === "pending")?.value ?? 0, tone: "accent" },
            ] : []}
            breakdown={data ? { title: "By status", centerLabel: "files", data: data.clearance_status } : undefined}
          />
        }
        search={{ placeholder: "Search by file #, B/L number, origin, destination…" }}
        quickFilters={[
          { name: "file_status", label: "Status", options: [
            { value: "opened", label: "Opened" }, { value: "assigned", label: "Assigned" }, { value: "submitted", label: "Submitted" },
            { value: "pending", label: "Pending" }, { value: "under_finance", label: "Under Finance" }, { value: "closed", label: "Closed" }] },
          { name: "file_type", label: "Type", options: [
            { value: "import", label: "Import" }, { value: "export", label: "Export" }, { value: "exbond", label: "Ex-bond" },
            { value: "transit", label: "Transit" }, { value: "bond", label: "Bond" }] },
          { name: "priority", label: "Priority", options: [
            { value: "standard", label: "Standard" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }] },
        ]}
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
