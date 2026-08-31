"use client";

import { ApiWorkbench, type WorkbenchAction, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconFuel } from "@/components/icons";

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));
const orderColumns = [{ key: "order_number", label: "Order" }, { key: "order_source", label: "Source", badge: true }, { key: "vehicle_name", label: "Vehicle / asset", render: (row: any) => row.vehicle_name || row.office_asset_name || row.clearance_file || "—" }, { key: "provider_name", label: "Provider" }, { key: "liters_requested", label: "Requested L" }, { key: "total_cost", label: "Cost", money: true }, { key: "order_status", label: "Status", badge: true }] as const;
const orderActions: WorkbenchAction[] = [
  { label: "Approve", path: (row) => `/api/v1/fuel-orders/${row.id}/approve/`, show: (row) => row.order_status === "pending", fields: [{ name: "liters_approved", label: "Approved litres", type: "number", required: true }, { name: "notes", label: "Approval notes", type: "textarea" }] },
  { label: "Reject", tone: "error", path: (row) => `/api/v1/fuel-orders/${row.id}/reject/`, show: (row) => row.order_status === "pending", fields: [{ name: "reason", label: "Reason", type: "textarea", required: true }] },
  { label: "Issue", path: (row) => `/api/v1/fuel-orders/${row.id}/issue/`, show: (row) => row.order_status === "approved", fields: [{ name: "liters_issued", label: "Litres issued", type: "number", required: true }, { name: "reference_code", label: "Issue reference" }, { name: "notes", label: "Issue notes", type: "textarea" }] },
  { label: "Cancel", tone: "error", path: (row) => `/api/v1/fuel-orders/${row.id}/cancel/`, show: (row) => !["issued", "cancelled"].includes(row.order_status), fields: [{ name: "reason", label: "Cancellation reason", type: "textarea", required: true }] },
];

const resources: WorkbenchResource[] = [
  {
    key: "orders", label: "Fuel orders", endpoint: "/api/v1/fuel-orders/",
    description: "Create cargo, clearance, or office fuel requests and complete their approval and issue lifecycle.", columns: [...orderColumns],
    fields: [
      { name: "order_source", label: "Order source", type: "select", required: true, defaultValue: "cargo", options: [{ value: "cargo", label: "Cargo / transport" }, { value: "clearance", label: "Clearance" }, { value: "office", label: "Office asset" }] },
      { name: "vehicle", label: "Vehicle", type: "searchable", endpoint: "/api/v1/vehicles/", labelKey: "name", show: (form) => form.order_source === "cargo" },
      { name: "trip", label: "Trip", type: "searchable", endpoint: "/api/v1/trips/", labelKey: "reference", show: (form) => form.order_source === "cargo" },
      { name: "truck_assignment", label: "Truck assignment", type: "searchable", endpoint: "/api/v1/truck-assignments/", labelKey: "truck_unit_display", show: (form) => form.order_source === "cargo" },
      { name: "clearance_file", label: "Clearance file", type: "searchable", endpoint: "/api/v1/clearance-files/", labelKey: "file_number", show: (form) => form.order_source === "clearance" },
      { name: "office_asset", label: "Office asset", type: "searchable", endpoint: "/api/v1/office-assets/", labelKey: "name", show: (form) => form.order_source === "office" },
      { name: "provider", label: "Provider", type: "searchable", endpoint: "/api/v1/providers/", labelKey: "name", required: true },
      { name: "station", label: "Station", type: "searchable", endpoint: "/api/v1/stations/", labelKey: "name" },
      { name: "liters_requested", label: "Litres requested", type: "number", required: true }, { name: "unit_price", label: "Unit price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" },
      { name: "payment_type", label: "Payment type", type: "select", required: true, options: [{ value: "deposit", label: "Provider cash deposit" }, { value: "credit", label: "Provider credit" }] },
      { name: "reference_code", label: "External reference" }, { name: "notes", label: "Request notes", type: "textarea" },
    ], actions: orderActions,
  },
  {
    key: "approvals", label: "My approvals", endpoint: "/api/v1/fuel-orders/by-approver/", canCreate: false, canEdit: false, canView: false,
    description: "A focused queue containing only fuel orders at an approval level you can decide.", columns: [...orderColumns], actions: orderActions,
  },
];

export default function FuelOrdersPage() {
  return <ApiWorkbench insights={[{ label: "Fuel order statistics", endpoint: "/api/v1/fuel-orders/stats/", helper: "Live order and issuance status", value: (data) => data.total_orders ?? data.count ?? "Ready" }]} title="Fuel orders" subtitle="Source-aware requests with approval, issue, provider settlement, and fleet linkage." icon={<IconFuel className="h-6 w-6" />} resources={resources} />;
}
