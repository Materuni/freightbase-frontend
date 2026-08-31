"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconInvoice } from "@/components/icons";

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));

const resources: WorkbenchResource[] = [
  {
    key: "invoices", label: "Invoices", endpoint: "/api/v1/invoices/",
    description: "Create invoice headers, manage delivery state, and collect payments. Numbers and totals are generated from line items by the server.",
    columns: [{ key: "invoice_number", label: "Invoice #" }, { key: "client_name", label: "Client" }, { key: "invoice_type", label: "Type", badge: true }, { key: "total_amount", label: "Total", money: true }, { key: "outstanding_amount", label: "Outstanding", money: true }, { key: "invoice_status", label: "Status", badge: true }],
    fields: [
      { name: "client", label: "Client", type: "searchable", endpoint: "/api/v1/clients/", labelKey: "name", required: true },
      { name: "invoice_type", label: "Invoice type", type: "select", required: true, options: [{ value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "other", label: "Other" }] },
      { name: "clearance_file", label: "Clearance file", type: "searchable", endpoint: "/api/v1/clearance-files/", labelKey: "file_number", show: (form) => form.invoice_type === "clearance" },
      { name: "trip", label: "Trip", type: "searchable", endpoint: "/api/v1/trips/", labelKey: "reference", show: (form) => form.invoice_type === "transport" },
      { name: "invoice_date", label: "Invoice date", type: "date", required: true }, { name: "due_date", label: "Due date", type: "date" },
      { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "tax_amount", label: "Tax amount", type: "number", defaultValue: "0" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    actions: [
      { label: "Send", path: (row) => `/api/v1/invoices/${row.id}/send/`, show: (row) => row.invoice_status === "draft" },
      { label: "Record payment", path: (row) => `/api/v1/invoices/${row.id}/record-payment/`, show: (row) => !["paid", "cancelled"].includes(row.invoice_status), fields: [{ name: "amount", label: "Amount received", type: "number", required: true }, { name: "method", label: "Method", type: "select", options: ["bank", "mobile", "cash", "cheque"].map((value) => ({ value, label: value })) }, { name: "reference", label: "Reference" }, { name: "payment_date", label: "Payment date", type: "date" }] },
      { label: "Cancel", tone: "error", path: (row) => `/api/v1/invoices/${row.id}/cancel/`, show: (row) => !["paid", "cancelled"].includes(row.invoice_status), fields: [{ name: "reason", label: "Cancellation reason", type: "textarea", required: true }] },
    ],
  },
  {
    key: "line-items", label: "Line items", endpoint: "/api/v1/invoice-line-items/",
    description: "The billable work that drives invoice subtotal and total calculations.",
    columns: [{ key: "invoice", label: "Invoice" }, { key: "description", label: "Description" }, { key: "quantity", label: "Quantity" }, { key: "unit_price", label: "Unit price", money: true }, { key: "total_amount", label: "Line total", money: true }, { key: "line_order", label: "Order" }],
    fields: [
      { name: "invoice", label: "Invoice", type: "searchable", endpoint: "/api/v1/invoices/", labelKey: "invoice_number", required: true },
      { name: "truck_assignment", label: "Truck assignment", type: "searchable", endpoint: "/api/v1/truck-assignments/", labelKey: "truck_unit_display" },
      { name: "description", label: "Description", type: "textarea", required: true }, { name: "quantity", label: "Quantity", type: "number", required: true, defaultValue: "1" },
      { name: "unit_price", label: "Unit price", type: "number", required: true }, { name: "line_order", label: "Display order", type: "number", defaultValue: "0" },
    ], canDelete: true,
  },
];

export default function InvoicesPage() {
  return <ApiWorkbench title="Invoices & billing" subtitle="Header-and-line-item billing with controlled send, payment, and cancellation actions." icon={<IconInvoice className="h-6 w-6" />} resources={resources} />;
}
