"use client";
import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatClientName } from "@/lib/textFormatting";
import { DEFAULT_PAGE_SIZE } from "@/lib/useList";
import { Button, TextArea } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { Pagination } from "@/components/Pagination";
import { IconInvoice } from "@/components/icons";
import { RECORD_KINDS } from "@/components/recordKinds";
import { apiDetail, invoiceHref, shortDate, type BillingKind } from "@/components/billing/types";
import type { PaymentPreset } from "@/components/billing/RecordPaymentModal";

interface Receipt {
  id: string;
  receipt_number: string;
  client: string;
  client_name: string | null;
  currency: string;
  amount: string;
  unallocated: string;
  receipt_date: string;
  payment_method: string;
  reference: string;
  recorded_by: string | null;
  cancelled: boolean;
  cancel_reason: string;
  allocations: Array<{ invoice: string; invoice_number: string; amount: string; source: string | null; ref: string | null }>;
}
export interface ClientCredit { client: string; client_name: string | null; currency: string; credit: string }
export interface PaymentFilters { method: string; from: string; to: string; creditOnly: boolean; status: string }
export const EMPTY_PAYMENT_FILTERS: PaymentFilters = { method: "", from: "", to: "", creditOnly: false, status: "active" };

export const PAYMENT_METHODS = [
  { value: "bank", label: "Bank transfer" },
  { value: "mobile", label: "Mobile money" },
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
];
const METHOD = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]));
const amount = (v: string | number, currency?: string) =>
  `${currency ? `${currency} ` : ""}${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Same colours as the rest of billing: blue clearance file, purple trip, grey credit on account. */
const SOURCE = {
  clearance: RECORD_KINDS.clearance,
  transport: RECORD_KINDS.trip,
  credit: { label: "Credit on account", tile: "bg-ink-100 text-ink-500", Icon: IconInvoice },
} as const;

const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-4 py-3.5 align-top text-sm";

/**
 * Thosmamis Payments tab: client payments on this page's invoices — what was
 * paid for (opening the invoice), the receipt, how much and when, credit
 * left, and who recorded it. Finance applies left-over credit or cancels.
 */
export function PaymentsTab({
  kind, search, client, currency, filters, refreshKey, canRecord, onApplyCredit, onChanged, onCredit,
}: {
  kind: BillingKind;
  search: string;
  client: string;
  currency: string;
  filters: PaymentFilters;
  refreshKey: number;
  canRecord: boolean;
  onApplyCredit: (preset: PaymentPreset) => void;
  onChanged: (message: string) => void;
  /** Unused client credit, for the page's header line. */
  onCredit?: (rows: ClientCredit[]) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [rows, setRows] = useState<Receipt[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Receipt | null>(null);
  const [reason, setReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const billing = kind === "clearance" ? { href: "/clearance/billing?tab=payments", label: "Clearance Billing" } : { href: "/trips/billing?tab=payments", label: "Transport Billing" };

  useEffect(() => { setPage(1); }, [search, client, currency, filters]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    api.get("/api/v1/client-receipts/", {
      params: {
        source: kind, status: filters.status, page, page_size: pageSize,
        search: search || undefined, client: client || undefined, currency: currency || undefined,
        method: filters.method || undefined, from: filters.from || undefined, to: filters.to || undefined,
        credit: filters.creditOnly ? "true" : undefined,
      },
    })
      .then(({ data }) => {
        if (!live) return;
        setRows(data.results ?? []);
        setCount(data.count ?? 0);
        onCredit?.(data.credit ?? []);
      })
      .catch((e) => { if (live) setError(apiDetail(e, "Couldn't load payments.")); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [kind, page, pageSize, search, client, currency, filters, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function cancel(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelling) return;
    if (!reason.trim()) { setCancelError("Give the reason for cancelling."); return; }
    setSaving(true);
    setCancelError(null);
    try {
      await api.post(`/api/v1/client-receipts/${cancelling.id}/cancel/`, { reason: reason.trim() });
      const number = cancelling.receipt_number;
      setCancelling(null);
      onChanged(`Payment ${number} cancelled. Its invoices are owing again.`);
    } catch (e2) {
      setCancelError(apiDetail(e2, "Couldn't cancel the payment."));
    } finally {
      setSaving(false);
    }
  }

  const cols = canRecord ? 6 : 5;

  return (
    <div>
      {error && <p className="m-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-ink-200 bg-ink-50">
            <tr>
              <th className={th}>{kind === "clearance" ? "File / Client" : "Trip / Client"}</th>
              <th className={th}>Receipt</th>
              <th className={th}>Paid</th>
              <th className={th}>Credit left</th>
              <th className={th}>Recorded by</th>
              {canRecord ? <th className={th} /> : null}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && (
              <tr><td colSpan={cols} className="px-4 py-10 text-center text-sm text-ink-400">Loading…</td></tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr><td colSpan={cols} className="px-4 py-10 text-center text-sm text-ink-400">Nothing here</td></tr>
            )}
            {rows.map((r) => {
              const left = Number(r.unallocated || 0);
              const clientLabel = formatClientName(r.client_name) || r.client_name || "";
              const first = r.allocations[0];
              const style = SOURCE[(first?.source as keyof typeof SOURCE) ?? "credit"] ?? SOURCE.credit;
              return (
                <tr key={r.id} className={`border-b border-ink-100 last:border-0 ${r.cancelled ? "bg-ink-50/40" : "hover:bg-ink-50/60"}`}>
                  {/* What was paid for: its number opening the invoice, the client beneath. */}
                  <td className={td}>
                    <div className="flex min-w-0 items-center">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.tile} [&>svg]:h-4 [&>svg]:w-4`} title={style.label}>
                        <style.Icon />
                      </span>
                      <div className="ml-3 min-w-0">
                        {r.allocations.length ? (
                          <span className="block whitespace-nowrap text-sm">
                            {r.allocations.map((a, i) => (
                              <Fragment key={`${a.invoice}-${i}`}>
                                {i > 0 ? <span className="mx-1 text-ink-300">·</span> : null}
                                <Link href={invoiceHref(a.invoice, kind, billing)}
                                  title={`${a.invoice_number}${r.allocations.length > 1 ? ` · ${amount(a.amount)}` : ""}`}
                                  className="font-semibold text-ink-900 hover:text-brand-600">
                                  {a.ref ?? a.invoice_number}
                                </Link>
                              </Fragment>
                            ))}
                          </span>
                        ) : (
                          <span className="block text-sm font-semibold text-ink-500">Credit on account</span>
                        )}
                        {clientLabel ? <span className="block max-w-[240px] truncate text-xs text-ink-500" title={clientLabel}>{clientLabel}</span> : null}
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    <span className={`whitespace-nowrap text-sm font-medium ${r.cancelled ? "text-ink-400 line-through" : "text-ink-700"}`}
                      title={r.reference ? `Ref ${r.reference}` : undefined}>
                      {r.receipt_number}
                    </span>
                    {r.cancelled ? (
                      <span className="block text-xs text-error-600" title={r.cancel_reason || undefined}>Cancelled{r.cancel_reason ? `: ${r.cancel_reason}` : ""}</span>
                    ) : null}
                  </td>
                  {/* What came in, with when and how beneath it. */}
                  <td className={td}>
                    <span className={`block whitespace-nowrap text-sm font-semibold tabular-nums ${r.cancelled ? "text-ink-400 line-through" : "text-ink-900"}`}>{amount(r.amount, r.currency)}</span>
                    <span className="block whitespace-nowrap text-xs text-ink-500" title={r.reference ? `Ref ${r.reference}` : undefined}>
                      {[shortDate(r.receipt_date), METHOD[r.payment_method] ?? r.payment_method].filter(Boolean).join(" · ")}
                    </span>
                  </td>
                  <td className={td}>
                    {left > 0 && !r.cancelled
                      ? <span className="font-semibold tabular-nums text-brand-600">{amount(left)}</span>
                      : <span className="text-xs text-ink-400">—</span>}
                  </td>
                  <td className={`${td} whitespace-nowrap text-ink-700`}>{r.recorded_by ?? <span className="text-xs text-ink-400">—</span>}</td>
                  {canRecord ? (
                    <td className={`${td} text-right`}>
                      {!r.cancelled ? (
                        <div className="flex justify-end gap-3 whitespace-nowrap text-xs font-medium">
                          {left > 0 ? (
                            <button type="button" className="text-brand-600 hover:text-brand-700"
                              onClick={() => onApplyCredit({ client: { value: r.client, label: clientLabel || "Client" }, currency: r.currency })}>
                              Apply credit
                            </button>
                          ) : null}
                          <button type="button" className="text-error-600 hover:text-error-700"
                            onClick={() => { setCancelling(r); setReason(""); setCancelError(null); }}>
                            Cancel
                          </button>
                        </div>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />

      <Modal open={Boolean(cancelling)} onClose={() => !saving && setCancelling(null)} tone="danger" title="Cancel payment"
        subtitle={cancelling ? `${cancelling.receipt_number} · ${amount(cancelling.amount, cancelling.currency)}` : undefined}>
        <form onSubmit={cancel} className="space-y-4">
          <ModalQuestion tone="danger">
            The invoices this payment went on will be owing again, and any credit left on it is removed. The cancelled receipt stays on record.
          </ModalQuestion>
          <TextArea label="Reason" required placeholder="e.g. Cheque bounced" value={reason} onChange={(e) => setReason(e.target.value)} />
          {cancelError && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{cancelError}</p>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setCancelling(null)}>Keep payment</Button>
            <Button type="submit" variant="danger" loading={saving} loadingLabel="Cancelling…">Cancel payment</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}
