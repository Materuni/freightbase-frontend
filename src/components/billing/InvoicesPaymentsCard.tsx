"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Button } from "@/components/primitives";
import { ConfirmActionDialog } from "@/components/ConfirmActionDialog";
import { RecordPaymentModal } from "@/components/billing/RecordPaymentModal";
import { InvoiceStatusPill } from "@/components/billing/InvoiceStatusPill";
import { apiDetail, invoiceHref, shortDate, type BillingKind } from "@/components/billing/types";

interface CardInvoice {
  id: string;
  invoice_number: string;
  invoice_status: string;
  invoice_date: string;
  due_date: string | null;
  currency: string;
  total_amount: string;
  paid_amount: string;
  outstanding_amount: string;
  days_overdue: number;
  is_amended: boolean;
}

const num = (v: string | number | null | undefined) => Number(v || 0) || 0;
const money = (v: string | number | null | undefined, currency?: string) =>
  `${currency ? `${currency} ` : ""}${num(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Thosmamis TripInvoicesCard, for files and trips alike: the record's
 * invoice and the money received on it — Billable · Invoiced · Paid ·
 * Outstanding, then each invoice. Invoices are
 * made automatically from the financials / quotation (the figures are the
 * invoice rows themselves; a Total row appears with more than one); Finance records
 * payments here, everyone else sees it read-only. Each payment, and cancelling one, is on
 * the invoice's own page (the invoice number opens it).
 */
export function InvoicesPaymentsCard({ kind, sourceId, refreshKey, agreed, agreedNote, client, onChanged }: {
  kind: BillingKind;
  /** The clearance file's or trip's id. */
  sourceId: string;
  refreshKey?: unknown;
  /** What the client agreed to pay, in the record's currency (the "Billable" figure). */
  agreed: { amount: number; currency: string };
  /** Small line under Billable, e.g. "incl. USD 240.00 charges". */
  agreedNote?: string;
  client: { id: string; name: string };
  onChanged?: () => void;
}) {
  const canRecord = usePermissions((s) => s.isFinance);
  const canBill = usePermissions((s) => s.isFinance || s.isOwnerOrHOD);
  const canSend = usePermissions((s) => s.isOwnerOrHOD);
  const [invoices, setInvoices] = useState<CardInvoice[]>([]);
  const [credit, setCredit] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [paying, setPaying] = useState<"receipt" | "credit" | null>(null);
  const [sending, setSending] = useState<CardInvoice | null>(null);
  const cur = agreed.currency;
  const noun = kind === "clearance" ? "file" : "trip";
  const back = kind === "clearance"
    ? { href: `/clearance/${sourceId}`, label: "file" }
    : { href: `/trips/${sourceId}`, label: "trip" };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const field = kind === "clearance" ? "clearance_file" : "trip";
      const rows = apiList((await api.get(`/api/v1/invoices/?${field}=${sourceId}`)).data) as CardInvoice[];
      setInvoices(rows);
      if (client.id) {
        const { data } = await api.get("/api/v1/client-receipts/open-invoices/", {
          params: { client: client.id, currency: cur, source: kind },
        }).catch(() => ({ data: { credit: 0 } }));
        setCredit(num(data.credit));
      }
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [kind, sourceId, client.id, cur]);
  useEffect(() => { void load(); }, [load, refreshKey]);

  const changed = (text: string) => {
    setNotice({ tone: "ok", text });
    void load();
    onChanged?.();
  };

  const live = useMemo(() => invoices.filter((i) => i.invoice_status !== "cancelled" && i.currency === cur), [invoices, cur]);
  const invoiced = live.reduce((s, i) => s + num(i.total_amount), 0);
  const paid = live.reduce((s, i) => s + num(i.paid_amount), 0);
  const outstanding = live.reduce((s, i) => s + num(i.outstanding_amount), 0);
  const notInvoiced = Math.max(Math.round((agreed.amount - invoiced) * 100) / 100, 0);
  const over = Math.max(Math.round((invoiced - agreed.amount) * 100) / 100, 0);
  const owing = outstanding > 0.005;
  const hasDraft = live.some((i) => i.invoice_status === "draft" && num(i.paid_amount) <= 0);


  async function makeDraft() {
    setBusy(true);
    try {
      await api.post(`/api/v1/${kind === "clearance" ? "clearance" : "transport"}-billing/make-draft/`,
        kind === "clearance" ? { clearance_file: sourceId } : { trip: sourceId });
      changed("Draft invoice made.");
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, "Couldn't make the invoice.") });
    } finally { setBusy(false); }
  }

  async function send() {
    if (!sending) return;
    setBusy(true);
    try {
      await api.post(`/api/v1/invoices/${sending.id}/send/`);
      changed(`Invoice ${sending.invoice_number} marked as sent.`);
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, "Couldn't mark the invoice as sent.") });
    } finally { setBusy(false); setSending(null); }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-ink-200 px-6 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink-900">Invoice &amp; payments</h2>
          <p className="text-sm text-ink-500">
            {canRecord ? `The ${noun}'s invoice and the money received on it.` : "View only — Finance records payments."}
            {credit > 0 ? <> · Client credit {money(credit, cur)}</> : null}
          </p>
        </div>
        {canRecord ? (
          <div className="flex flex-wrap gap-2">
            {owing && credit > 0 ? (
              <Button variant="secondary" onClick={() => setPaying("credit")}>Apply credit {money(credit, cur)}</Button>
            ) : null}
            {owing ? <Button onClick={() => setPaying("receipt")}>Record payment</Button> : null}
          </div>
        ) : null}
      </div>


      {notInvoiced > 0 && !hasDraft && !loading ? (
        <p className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-warning-50 px-6 py-2 text-xs text-warning-800">
          <span>{money(notInvoiced, cur)} of the {noun} is not on an invoice yet{live.length ? " (it went up after the invoice was sent)" : ""}.</span>
          {canBill ? (
            <button type="button" disabled={busy} onClick={() => void makeDraft()} className="font-semibold hover:underline disabled:opacity-50">
              Make draft invoice
            </button>
          ) : null}
        </p>
      ) : null}
      {over > 0 ? (
        <p className="border-b border-ink-100 bg-warning-50 px-6 py-2 text-xs text-warning-800">
          The invoices are {money(over, cur)} more than the {noun} is now worth.
        </p>
      ) : null}
      {notice ? (
        <p className={`border-b border-ink-100 px-6 py-2 text-sm ${notice.tone === "ok" ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700"}`}>{notice.text}</p>
      ) : null}

      {invoices.length ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-50 text-left text-xs text-ink-500">
              <tr>
                <th className="px-6 py-2.5 font-medium">Invoice</th>
                <th className="px-4 py-2.5 font-medium">Due</th>
                <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                <th className="px-4 py-2.5 text-right font-medium">Paid</th>
                <th className="px-4 py-2.5 text-right font-medium">Outstanding</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {invoices.map((inv) => (
                <Fragment key={inv.id}>
                  <tr className={inv.invoice_status === "cancelled" ? "opacity-60" : ""}>
                    <td className="px-6 py-3">
                      <Link href={invoiceHref(inv.id, kind, back)} className="font-semibold text-brand-600 hover:text-brand-700">{inv.invoice_number}</Link>
                      <span className="block text-xs text-ink-500">
                        {shortDate(inv.invoice_date)}{inv.is_amended ? " · amended after sending" : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-ink-700">{inv.due_date ? shortDate(inv.due_date) : "Not set"}</span>
                      {inv.days_overdue > 0 ? <span className="block text-[11px] font-medium text-error-600">{inv.days_overdue} days late</span> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(inv.total_amount, inv.currency)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(inv.paid_amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{money(inv.outstanding_amount)}</td>
                    <td className="px-4 py-3">
                      <InvoiceStatusPill status={inv.invoice_status} paid={inv.paid_amount} total={inv.total_amount} />
                      {canSend && inv.invoice_status === "draft" && num(inv.paid_amount) <= 0 ? (
                        <button type="button" className="mt-1 block whitespace-nowrap text-xs font-medium text-brand-600 hover:text-brand-700" onClick={() => setSending(inv)}>
                          Mark as sent
                        </button>
                      ) : null}
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
            {live.length > 1 ? (
              <tfoot className="border-t border-ink-200">
                <tr className="font-semibold">
                  <td className="px-6 py-3 text-ink-900" colSpan={2}>Total</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(invoiced, cur)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money(paid)}</td>
                  <td className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${owing ? "text-warning-700" : ""}`}>{money(outstanding)}</td>
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      ) : (
        <p className="px-6 py-4 text-sm text-ink-500">
          {loading ? "Loading invoices…" : `No invoice for this ${noun} yet. It is made as soon as the ${kind === "clearance" ? "financials are" : "quotation is"} recorded.`}
        </p>
      )}

      {paying ? (
        <RecordPaymentModal open mode={paying} kind={kind} recordKind={noun}
          preset={{ client: { value: client.id, label: client.name }, currency: cur }}
          ownInvoiceIds={live.map((i) => i.id)}
          onClose={() => setPaying(null)}
          onDone={(message) => { setPaying(null); changed(message); }} />
      ) : null}

      <ConfirmActionDialog
        open={sending !== null}
        onClose={() => !busy && setSending(null)}
        onConfirm={() => void send()}
        loading={busy}
        title="Mark invoice as sent"
        subtitle={`Invoice ${sending?.invoice_number ?? ""} is fixed once sent: later changes no longer change it, and any increase goes on a new invoice.`}
        question="Has this invoice been given to the client?"
        confirmLabel="Mark as sent"
      />
    </div>
  );
}
