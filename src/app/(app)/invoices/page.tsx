"use client";
import { ResourcePage } from "@/components/ResourcePage";
export default function Invoices() {
  return <ResourcePage title="Invoices" subtitle="Client billing & receivables" endpoint="/api/v1/invoices/"
    columns={[
      { key: "invoice_number", label: "Invoice #" },
      { key: "invoice_type", label: "Type", badge: true },
      { key: "total_amount", label: "Total", money: true },
      { key: "outstanding_amount", label: "Outstanding", money: true },
      { key: "invoice_status", label: "Status", badge: true },
    ]}
    formFields={[
      { name: "invoice_number", label: "Invoice number", required: true },
      { name: "client", label: "Client", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name" } },
      { name: "invoice_type", label: "Type", type: "select", options: [
        { value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "other", label: "Other" }] },
      { name: "invoice_date", label: "Invoice date", type: "date", required: true },
      { name: "due_date", label: "Due date", type: "date" },
      { name: "subtotal", label: "Subtotal", type: "number" },
      { name: "tax_amount", label: "Tax amount", type: "number" },
      { name: "total_amount", label: "Total amount", type: "number", required: true },
    ]}
    rowAction={{
      label: "Record payment",
      show: (r) => r.invoice_status !== "paid" && r.invoice_status !== "cancelled",
      path: (r) => `/api/v1/invoices/${r.id}/record-payment/`,
      fields: [
        { name: "amount", label: "Amount received", type: "number", required: true },
        { name: "method", label: "Method", type: "select", options: [
          { value: "bank", label: "Bank Transfer" }, { value: "mobile", label: "Mobile Money" },
          { value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" }] },
        { name: "reference", label: "Reference" },
        { name: "payment_date", label: "Payment date", type: "date" },
      ],
    }} />;
}
