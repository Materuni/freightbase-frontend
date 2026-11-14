"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { NumberedCell } from "@/components/NumberedCell";
import { IconInvoice, IconShield } from "@/components/icons";

// The methods BondPaymentHistory accepts.
const paymentMethods = [{ value: "bank_transfer", label: "Bank transfer" }, { value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" }, { value: "other", label: "Other" }];
const idList = (value: any) => String(value).split(",").map((item) => item.trim()).filter(Boolean);

const resources: WorkbenchResource[] = [
  {
    key: "inbond", label: "In-bond lifecycle", endpoint: "/api/v1/in-bond-files/", canCreate: false, canEdit: false,
    description: "Complete customs-bond lifecycle actions without manually creating disconnected financial or release records.",
    columns: [{ key: "reference_number", label: "Bond file", render: (row) => <NumberedCell href={`/bond/${row.id}`} number={row.reference_number} client={row.client_name} icon={<IconShield />} /> }, { key: "number_of_units", label: "Units" }, { key: "chassis_count", label: "Chassis" }, { key: "released_count", label: "Released" }, { key: "exited_count", label: "Exited" }, { key: "close_status", label: "Status", badge: true }],
    actions: [
      { label: "Create ex-bond", path: (row) => `/api/v1/in-bond-files/${row.id}/create-exbond/`, show: (row) => row.close_status !== "closed", fields: [{ name: "chassis_ids", label: "Chassis IDs", required: true, hint: "Comma-separated eligible chassis IDs.", serialize: idList }, { name: "pad_number", label: "PAD number", required: true }, { name: "exbond_tansad_number", label: "Ex-bond TANSAD" }, { name: "exbond_tansad_date", label: "TANSAD date", type: "date" }, { name: "released_date", label: "Release date", type: "date" }] },
      { label: "Generate invoice", path: (row) => `/api/v1/in-bond-files/${row.id}/generate-due-invoice/`, show: (row) => row.close_status !== "closed", fields: [{ name: "invoice_date", label: "Invoice date", type: "date" }, { name: "notes", label: "Notes", type: "textarea" }] },
      { label: "Remove chassis", tone: "error", path: (row) => `/api/v1/in-bond-files/${row.id}/remove-chassis/`, show: (row) => row.close_status !== "closed", fields: [{ name: "chassis_ids", label: "Chassis IDs to remove", required: true, serialize: idList }, { name: "reason", label: "Reason", type: "textarea", required: true }] },
      { label: "Close bond", tone: "error", path: (row) => `/api/v1/in-bond-files/${row.id}/close/`, show: (row) => row.close_status !== "closed", fields: [{ name: "notes", label: "Closing notes", type: "textarea" }] },
    ],
  },
  {
    key: "exbond", label: "Ex-bond releases", endpoint: "/api/v1/ex-bond-files/", canCreate: false, canEdit: false,
    description: "Bulk release or exit eligible chassis on an existing ex-bond record.",
    columns: [{ key: "inbond_file", label: "In-bond" }, { key: "pad_number", label: "PAD" }, { key: "exbond_tansad_number", label: "TANSAD" }, { key: "number_of_units", label: "Units" }, { key: "released_date", label: "Released", date: true }, { key: "status", label: "Status", badge: true }],
    actions: [{ label: "Update chassis", path: (row) => `/api/v1/ex-bond-files/${row.id}/update-chassis-status/`, fields: [{ name: "release_chassis_ids", label: "Release chassis IDs", hint: "Comma-separated IDs", serialize: idList }, { name: "exit_chassis_ids", label: "Exit chassis IDs", hint: "Comma-separated IDs", serialize: idList }, { name: "notes", label: "Notes", type: "textarea" }] }],
  },
  {
    key: "invoices", label: "Bond invoices", endpoint: "/api/v1/bond-invoices/", canCreate: false, canEdit: false,
    description: "Invoices generated from in-bond due cycles, including partial-payment history.",
    columns: [{ key: "inbond_reference", label: "Bond file", render: (row) => <NumberedCell href={`/bond/${row.inbond_file}`} number={row.inbond_reference} client={row.client_name} icon={<IconInvoice />} /> }, { key: "invoice_number", label: "Invoice" }, { key: "cycle_start", label: "Cycle start", date: true }, { key: "cycle_end", label: "Cycle end", date: true }, { key: "amount", label: "Amount", money: true }, { key: "payment_status", label: "Payment", badge: true }],
    actions: [{ label: "Add payment", path: (row) => `/api/v1/bond-invoices/${row.id}/add-payment/`, show: (row) => row.payment_status !== "paid", fields: [{ name: "amount_paid", label: "Payment amount", type: "number", required: true }, { name: "payment_date", label: "Payment date", type: "date", required: true }, { name: "payment_method", label: "Method", type: "select", options: paymentMethods }, { name: "notes", label: "Notes", type: "textarea" }] }],
  },
];

export default function BondControlPage() {
  return <ApiWorkbench title="Bond lifecycle & billing" subtitle="Customs-bond release controls, chassis transitions, and due-cycle invoices." icon={<IconShield className="h-6 w-6" />} resources={resources} />;
}
