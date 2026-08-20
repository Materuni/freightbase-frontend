"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";

export default function ClearanceWorkflowTypes() {
  return (
    <div>
      <div className="mb-4">
        <Link href="/clearance" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Clearance files</Link>
      </div>
      <ResourcePage
        title="Workflow types" subtitle="Define the stage pipeline for each kind of clearance job"
        endpoint="/api/v1/clearance-workflow-types/"
        columns={[
          { key: "name", label: "Name", render: (r) => (
            <Link href={`/clearance/workflow-types/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{r.name}</Link>
          ) },
          { key: "description", label: "Description" },
          { key: "stages", label: "Stages", render: (r) => r.stages?.length ?? 0 },
        ]}
        formFields={[
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description" },
        ]}
      />
    </div>
  );
}
