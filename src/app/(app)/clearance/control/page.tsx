"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconFile } from "@/components/icons";

const resources: WorkbenchResource[] = [
  {
    key: "files", label: "Workflow control", endpoint: "/api/v1/clearance-files/", canCreate: false, canEdit: false,
    description: "Start, assign, and advance stage-based clearance workflows using the server's canonical transition actions.",
    columns: [{ key: "file_number", label: "File" }, { key: "client_name", label: "Client" }, { key: "workflow_type_name", label: "Workflow" }, { key: "current_stage_name", label: "Current stage" }, { key: "assigned_to_name", label: "Assigned to" }, { key: "stage_due_at", label: "Due", date: true }, { key: "file_status", label: "Status", badge: true }],
    actions: [
      { label: "Start workflow", path: (row) => `/api/v1/clearance-files/${row.id}/start_workflow/`, show: (row) => !row.current_stage, fields: [{ name: "workflow_type", label: "Workflow type", type: "searchable", endpoint: "/api/v1/clearance-workflow-types/", labelKey: "name", required: true }, { name: "assigned_to", label: "Initial assignee", type: "searchable", endpoint: "/api/v1/auth/team/", labelKey: "display_name" }] },
      { label: "Assign", path: (row) => `/api/v1/clearance-files/${row.id}/assign/`, fields: [{ name: "assigned_to", label: "Assign to", type: "searchable", endpoint: "/api/v1/auth/team/", labelKey: "display_name", required: true }, { name: "notes", label: "Assignment notes", type: "textarea" }] },
      { label: "Advance", path: (row) => `/api/v1/clearance-files/${row.id}/advance/`, show: (row) => Boolean(row.current_stage), fields: [{ name: "notes", label: "Completion / handover notes", type: "textarea" }] },
    ],
  },
  {
    key: "stage-events", label: "Stage history", endpoint: "/api/v1/clearance-status-events/", canCreate: false, canEdit: false,
    description: "Immutable history of workflow stage changes across clearance files.",
    columns: [{ key: "file", label: "File" }, { key: "stage_name", label: "Stage" }, { key: "notes", label: "Notes" }, { key: "changed_by_email", label: "Changed by" }, { key: "created_at", label: "Changed", date: true }],
  },
  {
    key: "operational-events", label: "Operational history", endpoint: "/api/v1/clearance-operational-status-events/", canCreate: false, canEdit: false,
    description: "Operational status decisions, including the responsible person and any rejection notes.",
    columns: [{ key: "status_name", label: "Status" }, { key: "changed_by_name", label: "Changed by" }, { key: "changed_by_email", label: "Email" }, { key: "rejection_notes", label: "Rejection notes" }, { key: "created_at", label: "Changed", date: true }],
  },
];

export default function ClearanceControlPage() {
  return <ApiWorkbench title="Clearance workflow control" subtitle="Canonical stage transitions and complete operational audit timelines." icon={<IconFile className="h-6 w-6" />} resources={resources} />;
}
