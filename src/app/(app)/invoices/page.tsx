"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconInvoice } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";

export default function Invoices() {
  const { data, loading } = useAnalytics();

  return (
    <ResourcePage
      title="Invoices" subtitle="Client billing & receivables" endpoint="/api/v1/invoices/"
      createLabel="Create invoice"
      persistKey="shehena.invoices.filters.v1"
      icon={<IconInvoice className="h-5 w-5" />}
      analytics={
        <FeatureAnalytics
          loading={loading}
          tiles={data ? [
            { label: "Total invoiced", value: `TZS ${Number(data.kpis.total_billed).toLocaleString()}`, tone: "brand" },
            { label: "Collected", value: `TZS ${Number(data.kpis.total_paid).toLocaleString()}`, tone: "success" },
            { label: "Outstanding", value: `TZS ${Number(data.kpis.outstanding).toLocaleString()}`, tone: "accent" },
            { label: "Total invoices", value: data.kpis.invoices },
          ] : []}
          breakdown={data ? { title: "By status", centerLabel: "invoices", data: data.invoice_status } : undefined}
        />
      }
      search={{ placeholder: "Search by invoice number…" }}
      tabs={[
        { key: "all", label: "All" },
        { key: "draft", label: "Draft", filters: { invoice_status: "draft" } },
        { key: "sent", label: "Sent", filters: { invoice_status: "sent" } },
        { key: "partially_paid", label: "Partially Paid", filters: { invoice_status: "partially_paid" } },
        { key: "paid", label: "Paid", filters: { invoice_status: "paid" } },
        { key: "overdue", label: "Overdue", filters: { invoice_status: "overdue" } },
        { key: "cancelled", label: "Cancelled", filters: { invoice_status: "cancelled" } },
      ]}
      quickFilters={[
        { name: "invoice_type", label: "Type", options: [
          { value: "clearance", label: "Clearance" }, { value: "transport", label: "Transport" }, { value: "other", label: "Other" }] },
      ]}
      columns={[
        { key: "invoice_number", label: "Invoice #", render: (r) => (
          <Link href={`/invoices/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{r.invoice_number}</Link>
        ) },
        { key: "client_name", label: "Client", render: (r) => formatClientName(r.client_name) || r.client_name || "—" },
        { key: "invoice_type", label: "Type", badge: true },
        { key: "total_amount", label: "Total", money: true },
        { key: "outstanding_amount", label: "Outstanding", money: true },
        { key: "invoice_status", label: "Status", badge: true },
      ]}
      formFields={[
        { name: "invoice_number", label: "Invoice number", required: true },
        { name: "client", label: "Client", type: "select", required: true, optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name", formatLabel: formatClientName } },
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
      }}
    />
  );
}
