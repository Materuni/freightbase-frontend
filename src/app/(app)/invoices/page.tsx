"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { ClientsOweStrip } from "@/components/ClientsOweStrip";
import { NumberedCell } from "@/components/NumberedCell";
import { Badge } from "@/components/primitives";
import { IconFile, IconInvoice, IconLayers } from "@/components/icons";

interface InvoiceRow {
  id: string;
  invoice_number: string;
  client_name: string | null;
  invoice_type: string;
  clearance_file_ref: string | null;
  trip_reference: string | null;
  currency: string;
  total_amount: string;
  outstanding_amount: string;
  invoice_status: string;
  due_date: string | null;
  is_overdue: boolean;
}

function money(row: InvoiceRow, value: string) {
  return `${row.currency} ${Number(value || 0).toLocaleString()}`;
}

/** Leads with the file or trip the invoice bills, the client beneath — the
 * way the clearance and trips lists read. Opens the invoice. */
function billedFor(row: InvoiceRow) {
  const number = row.clearance_file_ref || row.trip_reference || row.invoice_number;
  const icon = row.clearance_file_ref ? <IconFile /> : row.trip_reference ? <IconLayers /> : <IconInvoice />;
  return <NumberedCell href={`/invoices/${row.id}`} number={number} client={row.client_name} icon={icon} />;
}

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));

const lineItems: WorkbenchResource =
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
  };

function invoicesResource(summary: React.ReactNode, onChanged: () => void): WorkbenchResource {
  return {
    key: "invoices", label: "Invoices", endpoint: "/api/v1/invoices/",
    summary, onChanged, canView: false,
    searchPlaceholder: "Search invoice, client, file number (406/2026) or trip number…",
    tabs: [
      { key: "all", label: "All" },
      { key: "draft", label: "Drafts", params: { invoice_status: "draft" } },
      { key: "outstanding", label: "Outstanding", params: { outstanding: "true" } },
      { key: "overdue", label: "Overdue", params: { overdue: "true" } },
      { key: "paid", label: "Paid", params: { invoice_status: "paid" } },
      { key: "cancelled", label: "Cancelled", params: { invoice_status: "cancelled" } },
    ],
    description: "Each row leads with the file or trip it bills. Totals come from the line items; send, record a payment or cancel from the row.",
    columns: [
      { key: "billed_for", label: "File / trip", render: billedFor },
      { key: "invoice_number", label: "Invoice", render: (row: InvoiceRow) => (
        <Link href={`/invoices/${row.id}`} className="whitespace-nowrap text-ink-600 hover:text-brand-600">{row.invoice_number}</Link>
      ) },
      { key: "total_amount", label: "Total", render: (row: InvoiceRow) => (
        <span className="whitespace-nowrap font-semibold tabular-nums">{money(row, row.total_amount)}</span>
      ) },
      { key: "outstanding_amount", label: "Outstanding", render: (row: InvoiceRow) => (
        <div className="whitespace-nowrap">
          <span className="font-semibold tabular-nums">{money(row, row.outstanding_amount)}</span>
          {row.is_overdue && row.due_date && (
            <span className="block text-xs text-error-600">Due {new Date(row.due_date).toLocaleDateString("en-GB")}</span>
          )}
        </div>
      ) },
      { key: "invoice_status", label: "Status", render: (row: InvoiceRow) => <Badge value={row.is_overdue ? "overdue" : row.invoice_status} /> },
    ],
    fields: [
      { name: "client", label: "Client", type: "searchable", endpoint: "/api/v1/clients/", labelKey: "name", required: true },
      { name: "invoice_type", label: "Invoice type", type: "select", required: true, options: [{ value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "other", label: "Other" }] },
      { name: "clearance_file", label: "Clearance file", type: "searchable", endpoint: "/api/v1/clearance-files/", labelKey: "file_ref", show: (form) => form.invoice_type === "clearance" },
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
  };
}


export default function InvoicesPage() {
  // Bumped after a payment, send or cancel so the totals follow the list.
  const [changes, setChanges] = useState(0);
  const resources = useMemo(
    () => [invoicesResource(<ClientsOweStrip refreshKey={changes} />, () => setChanges((n) => n + 1)), lineItems],
    [changes],
  );
  return <ApiWorkbench title="Invoices & billing" subtitle="What each file and trip has been billed, what is still owed, and payments received." icon={<IconInvoice className="h-6 w-6" />} resources={resources} />;
}
