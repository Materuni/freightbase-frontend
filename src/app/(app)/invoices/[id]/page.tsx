"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Badge, Field, Select, PageLoader } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconInvoice } from "@/components/icons";
import { formatAmountForAPI, maskAmountInput } from "@/lib/amountFormatting";
import { formatClientName } from "@/lib/textFormatting";

interface Invoice {
  id: string; invoice_number: string; client_name: string; invoice_type: string; invoice_status: string;
  clearance_file: string | null; clearance_file_ref: string | null; trip: string | null; trip_reference: string | null;
  invoice_date: string; due_date: string | null; currency: string; subtotal: string; tax_amount: string;
  total_amount: string; paid_amount: string; outstanding_amount: string;
}
interface Payment { id: string; amount: string; payment_date: string; method: string; reference: string; receipt_number: string | null }

function money(n: number | string, currency = "TZS") { return `${currency} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`; }

export default function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", method: "bank", reference: "", payment_date: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    api.get(`/api/v1/invoices/${id}/`).then((r) => setInvoice(r.data)).catch(() => {});
    api.get(`/api/v1/payments/?invoice=${id}`).then((r) => setPayments(apiList(r.data))).catch(() => setPayments([]));
  };
  useEffect(() => { if (id) load(); }, [id]);

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post(`/api/v1/invoices/${id}/record-payment/`, { ...form, amount: formatAmountForAPI(form.amount) });
      setPayOpen(false); setForm({ amount: "", method: "bank", reference: "", payment_date: "" }); load();
    } catch (e: any) {
      setErr(e.response?.data?.detail ?? "Couldn't record payment.");
    } finally { setBusy(false); }
  }

  if (!invoice) return <PageLoader />;
  const canPay = invoice.invoice_status !== "paid" && invoice.invoice_status !== "cancelled";

  return (
    <div>
      <Link href="/invoices" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Invoices</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconInvoice className="h-3.5 w-3.5 text-brand-500" /> Invoice
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{invoice.invoice_number}</div>
            <div className="mt-1 text-sm text-ink-500">{formatClientName(invoice.client_name) || invoice.client_name} · <span className="capitalize">{invoice.invoice_type}</span></div>
            {invoice.clearance_file && invoice.clearance_file_ref && (
              <div className="mt-1 text-sm text-ink-500">
                Clearance file <Link href={`/clearance/${invoice.clearance_file}`} className="font-semibold text-brand-600 hover:text-brand-700">{invoice.clearance_file_ref}</Link>
              </div>
            )}
            {invoice.trip && invoice.trip_reference && (
              <div className="mt-1 text-sm text-ink-500">
                Trip <Link href={`/trips/${invoice.trip}`} className="font-semibold text-brand-600 hover:text-brand-700">{invoice.trip_reference}</Link>
              </div>
            )}
          </div>
          <Badge value={invoice.invoice_status} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Invoice date</div><div className="text-sm font-medium text-ink-800">{invoice.invoice_date}</div></div>
          <div><div className="text-xs text-ink-400">Due date</div><div className="text-sm font-medium text-ink-800">{invoice.due_date ?? "—"}</div></div>
          <div><div className="text-xs text-ink-400">Subtotal</div><div className="text-sm font-medium text-ink-800">{money(invoice.subtotal, invoice.currency)}</div></div>
          <div><div className="text-xs text-ink-400">Tax</div><div className="text-sm font-medium text-ink-800">{money(invoice.tax_amount, invoice.currency)}</div></div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">Total</div><div className="text-lg font-bold text-ink-900">{money(invoice.total_amount, invoice.currency)}</div></div>
          <div><div className="text-xs text-ink-400">Paid</div><div className="text-lg font-bold text-success-600">{money(invoice.paid_amount, invoice.currency)}</div></div>
          <div><div className="text-xs text-ink-400">Outstanding</div><div className="text-lg font-bold text-accent-600">{money(invoice.outstanding_amount, invoice.currency)}</div></div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-ink-900">Payment history</h2>
          {canPay && <Button onClick={() => { setErr(null); setPayOpen(true); }}>Record payment</Button>}
        </div>
        <div className="space-y-2">
          {payments.length === 0 && <p className="text-sm text-ink-400">No payments recorded yet.</p>}
          {payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
              <span className="font-medium text-ink-800">{money(p.amount, invoice.currency)}</span>
              <span className="capitalize text-ink-500">{p.method}{p.reference ? ` · ${p.reference}` : ""}{p.receipt_number ? ` · receipt ${p.receipt_number}` : ""}</span>
              <span className="text-ink-400">{p.payment_date}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6">
        <DocumentsPanel appLabel="finance" modelName="invoice" objectId={invoice.id} />
      </div>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record payment"
        subtitle={`${invoice.invoice_number} · outstanding ${money(invoice.outstanding_amount, invoice.currency)}`}>
        <form onSubmit={recordPayment} className="space-y-4">
          <Field label="Amount received" placeholder="0.00" type="text" inputMode="decimal" required autoFocus value={form.amount} onChange={(e) => setForm({ ...form, amount: maskAmountInput(e.target.value, invoice.currency) })} />
          <Select label="Method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            <option value="bank">Bank Transfer</option><option value="mobile">Mobile Money</option>
            <option value="cash">Cash</option><option value="cheque">Cheque</option>
          </Select>
          <Field label="Reference" placeholder="e.g. TXN-4821" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <Field label="Payment date" type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
          {err && <p className="text-sm text-error-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy} loadingLabel="Saving…">Record payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
