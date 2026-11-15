"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { formatClientName } from "@/lib/textFormatting";
import { Button, Card, PageLoader, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { ConfirmActionDialog } from "@/components/ConfirmActionDialog";
import { DetailActions } from "@/components/DetailActions";
import type { DetailActionItem } from "@/lib/detailActions";
import { DatePicker } from "@/components/form/DatePicker";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { RecordPaymentModal } from "@/components/billing/RecordPaymentModal";
import { InvoiceStatusPill } from "@/components/billing/InvoiceStatusPill";
import { apiDetail, shortDate } from "@/components/billing/types";

interface LineItem { id: string; description: string; quantity: string; unit_price: string; total_amount: string }
interface InvoicePayment {
  id: string; amount: string; payment_date: string; method: string; reference: string; notes: string;
  receipt: string | null; receipt_number: string | null; receipt_amount: string | null; recorded_by: string | null;
  cancelled: boolean; cancelled_by: string | null; cancel_reason: string;
}
interface Invoice {
  id: string; invoice_number: string; client: string; client_name: string | null; invoice_type: string; invoice_status: string;
  clearance_file: string | null; clearance_file_ref: string | null; trip: string | null; trip_reference: string | null;
  invoice_date: string; due_date: string | null; currency: string; subtotal: string; tax_amount: string;
  total_amount: string; paid_amount: string; outstanding_amount: string; is_overdue: boolean; days_overdue: number;
  notes: string; sent_date: string | null; sent_by_name: string | null; cancelled_date: string | null;
  cancelled_by_name: string | null; cancellation_reason: string; is_amended: boolean; amended_at: string | null;
  line_items: LineItem[]; payments: InvoicePayment[];
}

const METHOD: Record<string, string> = { bank: "Bank transfer", mobile: "Mobile money", cash: "Cash", cheque: "Cheque" };
const money = (v: string | number, currency: string) =>
  `${currency} ${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const qty = (v: string) => Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

const th = "px-5 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-5 py-3.5 align-top text-sm";

function Info({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "md:col-span-2" : ""}>
      <h4 className="mb-1.5 text-sm font-medium text-ink-500">{label}</h4>
      <div className="text-sm text-ink-900">{children}</div>
    </div>
  );
}

/** Thosmamis InvoiceDetail: header with Record payment and Actions, the
 * payments on the invoice, then what it bills. */
/** Mounted at /invoices/[id] (Finance) and under each billing page
 * (/clearance/billing/invoices/[id], /trips/billing/invoices/[id]) so the
 * sidebar keeps the department's Billing open, as in Thosmamis. */
export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const canRecord = usePermissions((s) => s.isFinance);
  const canBill = usePermissions((s) => s.isFinance || s.isOwnerOrHOD);
  const canSend = usePermissions((s) => s.isOwnerOrHOD);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [missing, setMissing] = useState(false);
  const [back, setBack] = useState<{ href: string; label: string } | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"send" | "cancel" | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [dueOpen, setDueOpen] = useState(false);
  const [due, setDue] = useState("");
  const [cancelling, setCancelling] = useState<InvoicePayment | null>(null);
  const [paymentReason, setPaymentReason] = useState("");

  const load = useCallback(async () => {
    try {
      setInvoice((await api.get(`/api/v1/invoices/${id}/`)).data);
    } catch {
      setMissing(true);
    }
  }, [id]);
  useEffect(() => { if (id) void load(); }, [id, load]);

  // Back goes where the invoice was opened from (a billing page, a file);
  // opened directly, to the billing page it belongs to.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const from = q.get("from");
    if (from && from.startsWith("/")) setBack({ href: from, label: `Back to ${q.get("fromLabel") || "previous page"}` });
  }, []);

  if (missing) {
    return (
      <div className="rounded-lg border border-error-200 bg-error-50 p-4 text-sm text-error-700">
        Invoice not found. <Link href="/invoices" className="font-semibold underline">Back to invoices</Link>
      </div>
    );
  }
  if (!invoice) return <PageLoader />;

  const cur = invoice.currency;
  const total = Number(invoice.total_amount);
  const paid = Number(invoice.paid_amount);
  const progress = total > 0 ? Math.min((paid / total) * 100, 100) : 0;
  const closed = invoice.invoice_status === "cancelled";
  const owing = Number(invoice.outstanding_amount) > 0 && !closed;
  const source = invoice.clearance_file
    ? { href: `/clearance/${invoice.clearance_file}`, label: "View clearance file", ref: invoice.clearance_file_ref, kind: "clearance" as const }
    : invoice.trip
      ? { href: `/trips/${invoice.trip}`, label: "View trip", ref: invoice.trip_reference, kind: "transport" as const }
      : null;
  const backLink = back ?? (source?.kind === "clearance"
    ? { href: "/clearance/billing", label: "Back to Clearance Billing" }
    : source?.kind === "transport" ? { href: "/trips/billing", label: "Back to Transport Billing" }
      : { href: "/invoices", label: "Back to Invoices" });

  async function run(action: () => Promise<unknown>, ok: string, fail: string) {
    setBusy(true);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: "ok", text: ok });
      await load();
      return true;
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, fail) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const primary: DetailActionItem[] = owing && canRecord && source
    ? [{ id: "pay", label: "Record payment", onClick: () => setPaying(true) }] : [];
  const overflow: DetailActionItem[] = [
    ...(source ? [{ id: "source", label: source.label, onClick: () => router.push(source.href) }] : []),
    ...(canBill && !closed && invoice.invoice_status !== "paid"
      ? [{ id: "due", label: invoice.due_date ? "Change due date" : "Set due date", onClick: () => { setDue(invoice.due_date ?? ""); setDueOpen(true); } }] : []),
    ...(canSend && invoice.invoice_status === "draft" ? [{ id: "send", label: "Mark as sent", onClick: () => setConfirm("send") }] : []),
    ...(canSend && !closed && paid <= 0
      ? [{ id: "cancel", label: "Cancel invoice", destructive: true, onClick: () => { setCancelReason(""); setConfirm("cancel"); } }] : []),
  ];

  return (
    <div className="min-w-0 max-w-full">
      <div className="mb-4">
        <Link href={backLink.href} className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-700">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          {backLink.label}
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-2xl font-bold text-ink-900">{invoice.invoice_number}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            <InvoiceStatusPill status={invoice.invoice_status} paid={invoice.paid_amount} total={invoice.total_amount} />
            {invoice.is_amended ? (
              <span className="rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-medium text-warning-700"
                title={invoice.amended_at ? `Amended ${new Date(invoice.amended_at).toLocaleString("en-GB")}` : undefined}>
                Amended after sending
              </span>
            ) : null}
            {invoice.days_overdue > 0 && !closed ? <span className="text-error-600">• {invoice.days_overdue} days overdue</span> : null}
            <span className="text-ink-500">· {formatClientName(invoice.client_name) || invoice.client_name}</span>
          </div>
        </div>
        <div className="shrink-0">
          <DetailActions primary={primary} overflow={overflow} disabled={busy} />
        </div>
      </div>

      {notice && (
        <p role="status" className={`mb-4 rounded-lg px-3 py-2 text-sm ${notice.tone === "ok" ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700"}`}>
          {notice.text}
        </p>
      )}
      {closed ? (
        <p className="mb-4 rounded-lg bg-ink-100 px-3 py-2 text-sm text-ink-700">
          Cancelled{invoice.cancelled_date ? ` on ${shortDate(invoice.cancelled_date)}` : ""}{invoice.cancelled_by_name ? ` by ${invoice.cancelled_by_name}` : ""}
          {invoice.cancellation_reason ? ` — ${invoice.cancellation_reason}` : ""}.
        </p>
      ) : null}

      {/* Payment management */}
      <Card className="mb-6 min-w-0 overflow-hidden">
        <div className="px-4 py-5 sm:px-6">
          <h2 className="text-base font-semibold text-ink-900">Payment management</h2>
          <p className="mt-1 text-sm text-ink-500">Track and manage payments for this invoice.</p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-ink-200 p-4">
              <p className="mb-1 text-xs text-ink-500">Total amount</p>
              <p className="text-xl font-semibold tabular-nums text-ink-900">{money(invoice.total_amount, cur)}</p>
            </div>
            <div className="rounded-lg border border-ink-200 p-4">
              <p className="mb-1 text-xs text-ink-500">Total received</p>
              <p className="text-xl font-semibold tabular-nums text-success-600">{money(invoice.paid_amount, cur)}</p>
            </div>
            <div className="rounded-lg border border-ink-200 p-4">
              <p className="mb-1 text-xs text-ink-500">Outstanding</p>
              <p className={`text-xl font-semibold tabular-nums ${owing ? "text-error-600" : "text-ink-900"}`}>{money(invoice.outstanding_amount, cur)}</p>
            </div>
            <div className="rounded-lg border border-ink-200 p-4">
              <p className="mb-1 text-xs text-ink-500">Payment progress</p>
              <p className="text-xl font-semibold tabular-nums text-brand-600">{progress.toFixed(1)}%</p>
              <div className="mt-2 h-2 w-full rounded-full bg-ink-200">
                <div className="h-2 rounded-full bg-brand-500 transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        {invoice.payments.length > 0 ? (
          <div className="overflow-x-auto border-t border-ink-200">
            <table className="w-full min-w-[52rem]">
              <thead className="border-b border-ink-200 bg-ink-50">
                <tr>
                  <th className={th}>Type</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                  <th className={th}>Method</th>
                  <th className={th}>Date</th>
                  <th className={th}>Recorded by</th>
                  <th className={th}>Notes</th>
                  {canRecord ? <th className={`${th} text-right`}>Actions</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {invoice.payments.map((p) => {
                  // What the payment did to the invoice: paid it all at once, or part of it.
                  const full = Number(p.amount) >= total - 0.005;
                  const notes = [
                    p.notes || (p.receipt_number ? `Receipt ${p.receipt_number}` : ""),
                    p.cancelled && p.cancel_reason ? `Cancelled: ${p.cancel_reason}` : "",
                  ].filter(Boolean).join(" · ");
                  return (
                  <tr key={p.id} className={p.cancelled ? "bg-ink-50/40 text-ink-400" : "hover:bg-ink-50/60"}>
                    <td className={`${td} ${p.cancelled ? "text-ink-400" : "text-ink-900"}`}>{full ? "Full payment" : "Partial payment"}</td>
                    <td className={`${td} whitespace-nowrap font-medium tabular-nums ${p.cancelled ? "text-ink-400 line-through" : "text-ink-900"}`}>{money(p.amount, cur)}</td>
                    <td className={td}>
                      {p.cancelled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600"
                          title={[p.cancelled_by ? `By ${p.cancelled_by}` : "", p.cancel_reason].filter(Boolean).join(" — ") || undefined}>
                          <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />Cancelled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-success-500" />Confirmed
                        </span>
                      )}
                    </td>
                    <td className={`${td} text-ink-600`}>
                      <span className="inline-flex items-start gap-1.5">
                        {METHOD[p.method] ?? p.method ?? "—"}
                        {p.reference ? (
                          <span className="mt-0.5 cursor-help text-ink-400" title={p.reference} aria-label={`Payment reference: ${p.reference}`}>
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className={`${td} whitespace-nowrap tabular-nums text-ink-600`}>{shortDate(p.payment_date)}</td>
                    <td className={`${td} text-ink-600`}><span className="line-clamp-2">{p.recorded_by || "—"}</span></td>
                    <td className={`${td} text-ink-600`}><span className="line-clamp-2 break-words" title={notes || undefined}>{notes || "—"}</span></td>
                    {canRecord ? (
                      <td className={`${td} text-right`}>
                        {!p.cancelled ? (
                          <button type="button" className="text-xs font-medium text-error-600 hover:text-error-700" title="Cancel this payment"
                            onClick={() => { setPaymentReason(""); setCancelling(p); }}>
                            Cancel
                          </button>
                        ) : <span className="text-ink-300">—</span>}
                      </td>
                    ) : null}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mx-4 mb-5 rounded-lg border border-ink-200 p-8 text-center sm:mx-6">
            <svg className="mx-auto h-10 w-10 text-ink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            <p className="mt-2 text-sm text-ink-500">No payments have been recorded for this invoice.</p>
          </div>
        )}
      </Card>

      {/* Invoice details */}
      <Card className="mb-6 min-w-0 overflow-hidden">
        <div className="px-4 py-5 sm:px-6">
          <h2 className="mb-4 text-base font-semibold text-ink-900">Invoice details</h2>
          <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <Info label="Client">
              <Link href={`/clients/${invoice.client}`} className="text-brand-600 hover:text-brand-700">{formatClientName(invoice.client_name) || invoice.client_name}</Link>
            </Info>
            <Info label="Invoice date">{shortDate(invoice.invoice_date)}</Info>
            <Info label="Due date">
              {invoice.due_date ? shortDate(invoice.due_date) : <span className="rounded bg-ink-100 px-1.5 py-0.5 text-xs font-medium text-ink-600">Not set</span>}
            </Info>
            <Info label="Currency">{cur}</Info>
            {source ? (
              <Info label={source.kind === "clearance" ? "Clearance file" : "Trip"}>
                <Link href={source.href} className="text-brand-600 hover:text-brand-700">{source.ref}</Link>
              </Info>
            ) : null}
            <Info label="Sent">
              {invoice.sent_date ? `${shortDate(invoice.sent_date)}${invoice.sent_by_name ? ` by ${invoice.sent_by_name}` : ""}` : <span className="text-ink-500">Not sent yet</span>}
            </Info>
            {invoice.notes ? <Info label="Notes" wide><span className="whitespace-pre-line text-ink-700">{invoice.notes}</span></Info> : null}
          </div>

          <h3 className="mb-3 text-base font-semibold text-ink-900">Line items</h3>
          <div className="overflow-hidden rounded-lg border border-ink-200">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <thead className="bg-ink-50">
                  <tr>
                    <th className={`${th} w-[45%]`}>Description</th>
                    <th className={`${th} w-[15%]`}>Quantity</th>
                    <th className={`${th} w-[20%]`}>Unit price</th>
                    <th className={`${th} w-[20%] text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {invoice.line_items.length ? invoice.line_items.map((line) => (
                    <tr key={line.id}>
                      <td className={`${td} break-words text-ink-900`}>{line.description}</td>
                      <td className={`${td} whitespace-nowrap text-ink-600`}>{qty(line.quantity)}</td>
                      <td className={`${td} whitespace-nowrap tabular-nums text-ink-600`}>{money(line.unit_price, cur)}</td>
                      <td className={`${td} whitespace-nowrap text-right font-medium tabular-nums text-ink-900`}>{money(line.total_amount, cur)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} className={`${td} text-ink-500`}>No line items.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex justify-end border-t border-ink-200 pt-4">
            <dl className="w-64 text-sm">
              <div className="flex justify-between py-1.5"><dt className="text-ink-500">Subtotal</dt><dd className="font-medium tabular-nums text-ink-900">{money(invoice.subtotal, cur)}</dd></div>
              {Number(invoice.tax_amount) > 0 ? (
                <div className="flex justify-between py-1.5"><dt className="text-ink-500">Tax</dt><dd className="font-medium tabular-nums text-ink-900">{money(invoice.tax_amount, cur)}</dd></div>
              ) : null}
              <div className="mt-1 flex justify-between border-t border-ink-200 pt-2"><dt className="font-semibold text-ink-900">Total</dt><dd className="font-semibold tabular-nums text-ink-900">{money(invoice.total_amount, cur)}</dd></div>
            </dl>
          </div>
        </div>
      </Card>

      <DocumentsPanel appLabel="finance" modelName="invoice" objectId={invoice.id} />

      {paying && source ? (
        <RecordPaymentModal open mode="receipt" kind={source.kind} recordKind="invoice"
          preset={{ client: { value: invoice.client, label: invoice.client_name ?? "Client" }, currency: cur, invoiceId: invoice.id }}
          onClose={() => setPaying(false)}
          onDone={(message) => { setPaying(false); setNotice({ tone: "ok", text: message }); void load(); }} />
      ) : null}

      <Modal open={dueOpen} onClose={() => !busy && setDueOpen(false)} size="sm"
        title={invoice.due_date ? "Change due date" : "Set due date"} subtitle="When the client should have paid this invoice by.">
        <DatePicker id="invoice_due" label="Due date" value={due} onValueChange={setDue} minDate={invoice.invoice_date} placeholder="Select the date" />
        <ModalActions>
          {invoice.due_date ? (
            <Button type="button" variant="ghost" disabled={busy} onClick={async () => {
              if (await run(() => api.patch(`/api/v1/invoices/${invoice.id}/`, { due_date: null }), "Due date cleared.", "Couldn't clear the due date.")) setDueOpen(false);
            }}>Clear</Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={() => setDueOpen(false)}>Cancel</Button>
          <Button type="button" loading={busy} disabled={!due} onClick={async () => {
            if (await run(() => api.patch(`/api/v1/invoices/${invoice.id}/`, { due_date: due }), `Due date set to ${shortDate(due)}.`, "Couldn't set the due date.")) setDueOpen(false);
          }}>Save</Button>
        </ModalActions>
      </Modal>

      <ConfirmActionDialog
        open={confirm === "send"}
        onClose={() => !busy && setConfirm(null)}
        loading={busy}
        onConfirm={async () => { await run(() => api.post(`/api/v1/invoices/${invoice.id}/send/`), "Invoice marked as sent.", "Couldn't mark the invoice as sent."); setConfirm(null); }}
        title="Mark invoice as sent"
        subtitle={`${invoice.invoice_number} is fixed once sent: later changes to the financials go on a new invoice.`}
        question="Has this invoice been given to the client?"
        confirmLabel="Mark as sent"
      />

      <ConfirmActionDialog
        open={confirm === "cancel"}
        onClose={() => !busy && setConfirm(null)}
        loading={busy}
        variant="danger"
        onConfirm={async () => {
          if (!cancelReason.trim()) { setNotice({ tone: "error", text: "Give the reason for cancelling the invoice." }); setConfirm(null); return; }
          await run(() => api.post(`/api/v1/invoices/${invoice.id}/cancel/`, { reason: cancelReason.trim() }), "Invoice cancelled.", "Couldn't cancel the invoice.");
          setConfirm(null);
        }}
        title="Cancel invoice"
        subtitle={`${invoice.invoice_number} (${money(invoice.total_amount, cur)}) stops counting as owed. It stays on record as cancelled.`}
        confirmLabel="Cancel invoice"
      >
        <TextArea label="Reason" required placeholder="e.g. Raised twice by mistake" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
      </ConfirmActionDialog>

      <ConfirmActionDialog
        open={cancelling !== null}
        onClose={() => !busy && setCancelling(null)}
        loading={busy}
        variant="danger"
        onConfirm={async () => {
          if (!cancelling) return;
          if (!paymentReason.trim()) { setNotice({ tone: "error", text: "Give the reason for cancelling the payment." }); setCancelling(null); return; }
          // A split of a client receipt goes with its receipt; a direct payment on its own.
          const url = cancelling.receipt
            ? `/api/v1/client-receipts/${cancelling.receipt}/cancel/`
            : `/api/v1/payments/${cancelling.id}/cancel/`;
          await run(() => api.post(url, { reason: paymentReason.trim() }),
            `Payment${cancelling.receipt_number ? ` ${cancelling.receipt_number}` : ""} of ${money(cancelling.amount, cur)} cancelled.`, "Couldn't cancel the payment.");
          setCancelling(null);
        }}
        title="Cancel payment"
        subtitle={cancelling && cancelling.receipt_amount && Number(cancelling.receipt_amount) > Number(cancelling.amount)
          ? `Receipt ${cancelling.receipt_number} (${money(cancelling.receipt_amount, cur)}) also paid other invoices; cancelling it takes it off all of them.`
          : "The payment is excluded from the invoice totals and the invoice owes it again. The cancelled receipt stays on record."}
        confirmLabel="Cancel payment"
      >
        <TextArea label="Reason" required placeholder="e.g. Cheque bounced" value={paymentReason} onChange={(e) => setPaymentReason(e.target.value)} />
      </ConfirmActionDialog>
    </div>
  );
}
