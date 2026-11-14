"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatClientName } from "@/lib/textFormatting";
import { DEFAULT_PAGE_SIZE } from "@/lib/useList";
import { Button, Checkbox, RowActionButton, Select, TextArea } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { Pagination } from "@/components/Pagination";
import { apiDetail, money, shortDate, type BillingKind } from "@/components/billing/types";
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
  allocations: Array<{ invoice: string; invoice_number: string; amount: string; ref: string | null }>;
}

const METHOD: Record<string, string> = { bank: "Bank transfer", mobile: "Mobile money", cash: "Cash", cheque: "Cheque" };

/** Money received from clients on this page's invoices, and credit still to use. */
export function PaymentsTab({
  kind, search, client, currency, refreshKey, canRecord, onApplyCredit, onChanged,
}: {
  kind: BillingKind;
  search: string;
  client: string;
  currency: string;
  refreshKey: number;
  canRecord: boolean;
  onApplyCredit: (preset: PaymentPreset) => void;
  onChanged: (message: string) => void;
}) {
  const [status, setStatus] = useState("active");
  const [creditOnly, setCreditOnly] = useState(false);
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

  useEffect(() => { setPage(1); }, [search, client, currency, status, creditOnly]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    api.get("/api/v1/client-receipts/", {
      params: {
        source: kind, status, page, page_size: pageSize,
        search: search || undefined, client: client || undefined, currency: currency || undefined,
        credit: creditOnly ? "true" : undefined,
      },
    })
      .then(({ data }) => { if (live) { setRows(data.results ?? []); setCount(data.count ?? 0); } })
      .catch((e) => { if (live) setError(apiDetail(e, "Couldn't load payments.")); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [kind, status, page, pageSize, search, client, currency, creditOnly, refreshKey]);

  async function cancel(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelling) return;
    if (!reason.trim()) { setCancelError("Give the reason for cancelling."); return; }
    setSaving(true);
    setCancelError(null);
    try {
      await api.post(`/api/v1/client-receipts/${cancelling.id}/cancel/`, { reason });
      const number = cancelling.receipt_number;
      setCancelling(null);
      onChanged(`Receipt ${number} cancelled. Its invoices are owing again.`);
    } catch (e2) {
      setCancelError(apiDetail(e2, "Couldn't cancel the receipt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 border-b border-ink-100 px-4 py-3">
        <div className="w-44">
          <Select aria-label="Which receipts" dense value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="active">Received</option>
            <option value="cancelled">Cancelled</option>
            <option value="all">All</option>
          </Select>
        </div>
        <Checkbox label="Only with credit left" checked={creditOnly} onChange={(e) => setCreditOnly(e.target.checked)} />
      </div>
      {error && <p className="m-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <th className="whitespace-nowrap px-4 py-3">Receipt</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Paid</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Credit left</th>
              <th className="whitespace-nowrap px-4 py-3">Recorded by</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">Loading…</td></tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">No payments recorded yet.</td></tr>
            )}
            {rows.map((r) => {
              const creditLeft = Number(r.unallocated || 0);
              const clientLabel = formatClientName(r.client_name) || r.client_name || "";
              return (
                <tr key={r.id} className="border-b border-ink-100 align-top last:border-0 hover:bg-ink-50/60">
                  <td className="px-4 py-3">
                    <span className={`block font-semibold tabular-nums ${r.cancelled ? "text-ink-400 line-through" : "text-ink-900"}`}>{r.receipt_number}</span>
                    <span className="block max-w-[220px] truncate text-xs text-ink-500" title={clientLabel}>{clientLabel}</span>
                    <span className="block text-xs text-ink-400">
                      {shortDate(r.receipt_date)} · {METHOD[r.payment_method] ?? r.payment_method}{r.reference ? ` · ${r.reference}` : ""}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(r.currency, r.amount)}</td>
                  <td className="px-4 py-3">
                    {r.cancelled ? (
                      <span className="text-xs text-error-600">Cancelled{r.cancel_reason ? `: ${r.cancel_reason}` : ""}</span>
                    ) : r.allocations.length === 0 ? (
                      <span className="text-xs text-ink-400">Not yet on an invoice</span>
                    ) : (
                      <ul className="space-y-0.5">
                        {r.allocations.map((a, i) => (
                          <li key={`${a.invoice}-${i}`} className="whitespace-nowrap text-xs text-ink-600">
                            <Link href={`/invoices/${a.invoice}`} className="font-medium text-brand-600 hover:text-brand-700">{a.ref ?? a.invoice_number}</Link>
                            {a.ref && <span className="text-ink-400"> · {a.invoice_number}</span>}
                            <span className="tabular-nums"> — {money(r.currency, a.amount)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-700">{creditLeft > 0 ? money(r.currency, creditLeft) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-600">{r.recorded_by ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {canRecord && !r.cancelled && (
                      <span className="inline-flex gap-2">
                        {creditLeft > 0 && (
                          <RowActionButton onClick={() => onApplyCredit({ client: { value: r.client, label: clientLabel || "Client" }, currency: r.currency })}>
                            Apply credit
                          </RowActionButton>
                        )}
                        <RowActionButton tone="error" onClick={() => { setCancelling(r); setReason(""); setCancelError(null); }}>Cancel</RowActionButton>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />

      <Modal open={Boolean(cancelling)} onClose={() => setCancelling(null)} tone="danger" title="Cancel receipt"
        subtitle={cancelling ? `${cancelling.receipt_number} · ${money(cancelling.currency, cancelling.amount)}` : undefined}>
        <form onSubmit={cancel} className="space-y-4">
          <ModalQuestion tone="danger">
            The invoices this receipt paid will be owing again, and any credit left on it is removed. This cannot be undone.
          </ModalQuestion>
          <TextArea label="Reason" required placeholder="Why is this receipt being cancelled?" value={reason} onChange={(e) => setReason(e.target.value)} />
          {cancelError && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{cancelError}</p>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setCancelling(null)}>Keep receipt</Button>
            <Button type="submit" variant="danger" loading={saving} loadingLabel="Cancelling…">Cancel receipt</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}
