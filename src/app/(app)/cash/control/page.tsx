"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconCash } from "@/components/icons";

const resources: WorkbenchResource[] = [
  {
    key: "approvals", label: "My approval queue", endpoint: "/api/v1/cash-requests/by-approver/", canCreate: false, canEdit: false, canView: false,
    description: "Only cash requests whose current approval level can be decided by you.",
    columns: [{ key: "request_number", label: "Request" }, { key: "requested_by_name", label: "Requested by" }, { key: "description", label: "Description" }, { key: "amount_requested", label: "Requested", money: true }, { key: "urgency", label: "Urgency", badge: true }, { key: "approval_status", label: "Approval", badge: true }],
    actions: [
      { label: "Approve", path: (row) => `/api/v1/cash-requests/${row.id}/approve/`, show: (row) => row.can_approve !== false, fields: [{ name: "amount_approved", label: "Approved amount", type: "number", required: true }, { name: "notes", label: "Approval notes", type: "textarea" }] },
      { label: "Reject", tone: "error", path: (row) => `/api/v1/cash-requests/${row.id}/reject/`, show: (row) => row.can_reject !== false, fields: [{ name: "notes", label: "Reason", type: "textarea", required: true }] },
    ],
  },
  {
    key: "deposits", label: "Deposit lifecycle", endpoint: "/api/v1/container-deposits/", canCreate: false, canEdit: false,
    description: "Inspect container deposit history and apply explicit lifecycle transitions alongside refund and rollover flows.",
    columns: [{ key: "shipping_line_name", label: "Shipping line" }, { key: "container_size", label: "Container" }, { key: "amount", label: "Amount", money: true }, { key: "deposit_status", label: "Status", badge: true }, { key: "refunded_at", label: "Refunded", date: true }, { key: "created_at", label: "Created", date: true }],
    actions: [
      { label: "History", tone: "ink", method: "get", path: (row) => `/api/v1/container-deposits/${row.id}/history/`, resultTitle: "Deposit history" },
      { label: "Set status", path: (row) => `/api/v1/container-deposits/${row.id}/set-status/`, fields: [{ name: "deposit_status", label: "New status", type: "select", required: true, options: ["pending", "paid", "cleared", "refunded", "rolled_over"].map((value) => ({ value, label: value.replaceAll("_", " ") })) }, { name: "notes", label: "Transition notes", type: "textarea" }] },
    ],
  },
];

export default function CashControlPage() {
  return <ApiWorkbench title="Cash approvals & deposits" subtitle="Focused approval queue and accountable container-deposit transitions." icon={<IconCash className="h-6 w-6" />} resources={resources} />;
}
