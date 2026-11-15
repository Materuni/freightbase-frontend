"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconShield } from "@/components/icons";

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));
const paymentMethods = ["cash", "bank", "cheque", "mobile"].map((value) => ({ value, label: value.replaceAll("_", " ") }));
const vehicle = { name: "vehicle", label: "Vehicle", type: "searchable" as const, endpoint: "/api/v1/vehicles/", labelKey: "name", required: true };
const trip = { name: "linked_trip", label: "Related trip", type: "searchable" as const, endpoint: "/api/v1/trips/", labelKey: "reference" };

const resources: WorkbenchResource[] = [
  {
    key: "services", label: "Services", endpoint: "/api/v1/vehicle-services/",
    description: "Plan, approve, pay, and verify maintenance work while preserving the complete service history.",
    columns: [
      { key: "vehicle_name", label: "Vehicle" }, { key: "service_date", label: "Service date", date: true },
      { key: "service_description", label: "Work performed" }, { key: "service_cost", label: "Cost", money: true },
      { key: "approval_status", label: "Approval", badge: true }, { key: "payment_status", label: "Payment", badge: true },
    ],
    fields: [
      vehicle, { name: "service_date", label: "Service date", type: "date", required: true },
      { name: "service_category", label: "Category", type: "select", options: [{ value: "general", label: "General" }, { value: "transportation", label: "Transportation" }], defaultValue: "general" },
      { name: "service_types", label: "Service types", type: "multi-searchable", endpoint: "/api/v1/service-types/", labelKey: "name", required: true },
      { name: "service_provider", label: "Service provider" }, { name: "service_cost", label: "Service cost", type: "money" },
      { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" },
      { name: "invoice_number", label: "Invoice number" }, trip,
      { name: "service_description", label: "Service description", type: "textarea", required: true },
      { name: "notes", label: "Internal notes", type: "textarea" },
    ],
    actions: [
      { label: "Approve", path: (row) => `/api/v1/vehicle-services/${row.id}/approve/`, show: (row) => row.approval_status === "pending" },
      { label: "Reject", tone: "error", path: (row) => `/api/v1/vehicle-services/${row.id}/reject/`, show: (row) => row.approval_status === "pending", fields: [{ name: "feedback_description", label: "Reason", type: "textarea", required: true }] },
      { label: "Cancel payment", tone: "error", description: "Reverses every payment on this service, partial ones included; the money goes back to the branch.", path: (row) => `/api/v1/vehicle-services/${row.id}/cancel-payment/`, show: (row) => row.payment_status === "paid" || row.payment_status === "partially_paid", fields: [{ name: "reason", label: "Why is this payment being cancelled?", type: "textarea", required: true }] }, { payment: true, label: "Pay", path: (row) => `/api/v1/vehicle-services/${row.id}/pay/`, show: (row) => row.approval_status === "approved" && row.payment_status !== "paid", fields: [{ name: "amount", label: "Amount", type: "money", required: true }, { name: "payment_method", label: "Method", type: "select", options: paymentMethods, required: true }, { name: "reference_number", label: "Reference" }] },
      { label: "Verify", path: (row) => `/api/v1/vehicle-services/${row.id}/verify/`, show: (row) => !row.is_verified, fields: [{ name: "verification_notes", label: "Verification notes", type: "textarea" }] },
    ], canDelete: true,
  },
  {
    key: "fines", label: "Vehicle fines", endpoint: "/api/v1/vehicle-fines/", description: "Track traffic and regulatory fines against the responsible vehicle, trip, and driver.",
    columns: [{ key: "vehicle_name", label: "Vehicle" }, { key: "fine_number", label: "Fine #" }, { key: "violation_type", label: "Violation" }, { key: "fine_date", label: "Date", date: true }, { key: "fine_amount", label: "Amount", money: true }, { key: "fine_status", label: "Status", badge: true }],
    fields: [vehicle, { name: "fine_date", label: "Fine date", type: "date", required: true }, { name: "violation_type", label: "Violation type", required: true }, { name: "violation_location", label: "Location" }, { name: "fine_number", label: "Fine number", required: true }, { name: "issuing_authority", label: "Issuing authority" }, { name: "fine_amount", label: "Fine amount", type: "money", required: true }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "driver_at_time", label: "Driver", type: "searchable", endpoint: "/api/v1/drivers/", labelKey: "full_name" }, { name: "trip", label: "Trip", type: "searchable", endpoint: "/api/v1/trips/", labelKey: "reference" }, { name: "notes", label: "Notes", type: "textarea" }],
    actions: [{ label: "Cancel payment", tone: "error", description: "Reverses the fine payment; the fine goes back to pending.", path: (row) => `/api/v1/vehicle-fines/${row.id}/cancel-payment/`, show: (row) => row.payment_status === "paid", fields: [{ name: "reason", label: "Why is this payment being cancelled?", type: "textarea", required: true }] }, { payment: true, label: "Mark paid", path: (row) => `/api/v1/vehicle-fines/${row.id}/pay/`, show: (row) => row.payment_status !== "paid", fields: [{ name: "payment_date", label: "Payment date", type: "date", required: true }, { name: "payment_method", label: "Method", type: "select", options: paymentMethods }] }], canDelete: true,
  },
  {
    key: "insurance", label: "Insurance", endpoint: "/api/v1/vehicle-insurances/", description: "Monitor policies, payment state, expiry dates, and renewal urgency for horses and trailers.",
    columns: [{ key: "vehicle_name", label: "Vehicle" }, { key: "policy_number", label: "Policy" }, { key: "insurance_provider", label: "Provider" }, { key: "insurance_expiry_date", label: "Expires", date: true }, { key: "insurance_amount", label: "Premium", money: true }, { key: "expiry_warning_level", label: "Expiry", badge: true }],
    fields: [vehicle, { name: "insurance_type", label: "Insurance type", type: "select", required: true, options: [{ value: "horse", label: "Horse" }, { value: "trailer", label: "Trailer" }] }, { name: "insurance_provider", label: "Provider", required: true }, { name: "policy_number", label: "Policy number", required: true }, { name: "insurance_start_date", label: "Start date", type: "date", required: true }, { name: "insurance_expiry_date", label: "Expiry date", type: "date", required: true }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "insurance_amount", label: "Premium amount", type: "money", required: true }, { name: "notes", label: "Notes", type: "textarea" }],
    actions: [{ label: "Mark paid", path: (row) => `/api/v1/vehicle-insurances/${row.id}/mark_paid/`, show: (row) => !row.is_paid, fields: [{ name: "payment_date", label: "Payment date", type: "date", required: true }] }], canDelete: true,
  },
  {
    key: "notes", label: "Vehicle notes", endpoint: "/api/v1/vehicle-notes/", description: "Share incidents, maintenance alerts, feedback, and driver-conduct notes with an accountable resolution trail.",
    columns: [{ key: "vehicle_name", label: "Vehicle" }, { key: "title", label: "Title" }, { key: "category", label: "Category", badge: true }, { key: "priority", label: "Priority", badge: true }, { key: "resolution_status", label: "Resolution", badge: true }, { key: "created_at", label: "Created", date: true }],
    fields: [vehicle, trip, { name: "category", label: "Category", type: "select", defaultValue: "information", options: ["information", "feedback", "incident", "complaint", "maintenance_alert", "driver_conduct", "other"].map((value) => ({ value, label: value.replaceAll("_", " ") })) }, { name: "priority", label: "Priority", type: "select", defaultValue: "normal", options: ["low", "normal", "high", "urgent"].map((value) => ({ value, label: value })) }, { name: "title", label: "Title" }, { name: "description", label: "Description", type: "textarea", required: true }],
    actions: [{ label: "Acknowledge", path: (row) => `/api/v1/vehicle-notes/${row.id}/acknowledge/`, show: (row) => row.resolution_status === "open" }, { label: "Resolve", path: (row) => `/api/v1/vehicle-notes/${row.id}/resolve/`, show: (row) => row.resolution_status !== "resolved", fields: [{ name: "resolution_notes", label: "Resolution notes", type: "textarea", required: true }] }], canDelete: true,
  },
];

export default function FleetCompliancePage() {
  return <ApiWorkbench insights={[
      { label: "Compliance summary", endpoint: "/api/v1/vehicle-services/compliance_summary/", helper: "Live fleet maintenance compliance", value: (data) => data.compliant ?? data.total_compliant ?? data.count ?? "Ready" },
      { label: "Insurance expiring", endpoint: "/api/v1/vehicle-insurances/expiring/", helper: "Policies requiring renewal attention" },
      { label: "Licences expiring", endpoint: "/api/v1/drivers/license_expiring/", helper: "Drivers requiring licence follow-up" },
    ]} title="Fleet compliance & maintenance" subtitle="One operational workspace for maintenance, fines, policies, and vehicle follow-up." icon={<IconShield className="h-6 w-6" />} resources={resources} />;
}
