"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatAmountForAPI, getAmountPlaceholder, maskAmountInput } from "@/lib/amountFormatting";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { apiDetail, money, shortDate, type BillingKind } from "@/components/billing/types";

interface OpenInvoice {
  id: string;
  invoice_number: string;
  ref: string | null;
  due_date: string | null;
  outstanding_amount: string;
}

export interface PaymentPreset {
  client: { value: string; label: string };
  currency: string;
  /** Start with this invoice's outstanding filled in. */
  invoiceId?: string;
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toNumber(display: string) {
  const n = Number(formatAmountForAPI(display || "0"));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Record money received from a client and split it across that client's open
 * invoices on this page ("receipt"), or split credit the client already has
 * ("credit"). Whatever is not split stays as the client's credit.
 */
export function RecordPaymentModal({
  open, mode, kind, preset, onClose, onDone,
}: {
  open: boolean;
  mode: "receipt" | "credit";
  kind: BillingKind;
  preset?: PaymentPreset | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [client, setClient] = useState<{ value: string; label: string } | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState("bank");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [invoices, setInvoices] = useState<OpenInvoice[]>([]);
  const [credit, setCredit] = useState(0);
  const [splits, setSplits] = useState<Record<string, string>>({});
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per time the form is opened: pressing Save twice records once.
  const saveKey = useRef("");

  useEffect(() => {
    if (!open) return;
    saveKey.current = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setClient(preset?.client ?? null);
    setCurrency(preset?.currency ?? "USD");
    setAmount(""); setDate(today()); setMethod("bank"); setReference(""); setNotes("");
    setInvoices([]); setSplits({}); setCredit(0); setError(null);
  }, [open, preset]);

  useEffect(() => {
    if (!open || !client) { setInvoices([]); setCredit(0); return; }
    let live = true;
    setLoadingInvoices(true);
    api.get("/api/v1/client-receipts/open-invoices/", { params: { client: client.value, currency, source: kind } })
      .then(({ data }) => {
        if (!live) return;
        const rows: OpenInvoice[] = data.invoices ?? [];
        setInvoices(rows);
        setCredit(Number(data.credit || 0));
        const wanted = preset?.invoiceId ? rows.find((r) => r.id === preset.invoiceId) : undefined;
        if (wanted) {
          const owing = maskAmountInput(wanted.outstanding_amount, currency);
          setSplits({ [wanted.id]: owing });
          if (mode === "receipt") setAmount(owing);
        } else {
          setSplits({});
        }
      })
      .catch((e) => { if (live) setError(apiDetail(e, "Couldn't load the client's invoices.")); })
      .finally(() => { if (live) setLoadingInvoices(false); });
    return () => { live = false; };
  }, [open, client, currency, kind, mode, preset]);

  const available = mode === "receipt" ? toNumber(amount) : credit;
  const split = useMemo(() => Object.values(splits).reduce((sum, v) => sum + toNumber(v), 0), [splits]);
  const left = Math.round((available - split) * 100) / 100;

  function spreadOldestFirst() {
    let remaining = available;
    const next: Record<string, string> = {};
    for (const invoice of invoices) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, Number(invoice.outstanding_amount));
      if (take > 0) next[invoice.id] = maskAmountInput(String(take), currency);
      remaining = Math.round((remaining - take) * 100) / 100;
    }
    setSplits(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!client) { setError("Choose the client."); return; }
    if (mode === "receipt" && toNumber(amount) <= 0) { setError("Enter the amount received."); return; }
    if (left < 0) {
      setError(mode === "receipt" ? "The amounts below add up to more than the amount received."
        : "The amounts below add up to more than the credit available.");
      return;
    }
    const allocations = Object.entries(splits)
      .map(([invoice, value]) => ({ invoice, amount: formatAmountForAPI(value) }))
      .filter((row) => Number(row.amount) > 0);
    if (mode === "credit" && allocations.length === 0) { setError("Enter at least one amount to apply."); return; }
    setSaving(true);
    setError(null);
    try {
      if (mode === "receipt") {
        const { data } = await api.post("/api/v1/client-receipts/", {
          client: client.value, currency, amount: formatAmountForAPI(amount), receipt_date: date,
          payment_method: method, reference, notes, allocations,
        }, { headers: { "Idempotency-Key": saveKey.current } });
        const unused = Number(data.unallocated || 0);
        onDone(`Receipt ${data.receipt_number} recorded — ${money(currency, data.amount)}`
          + (unused > 0 ? `, ${money(currency, unused)} kept as the client's credit.` : "."));
      } else {
        const { data } = await api.post("/api/v1/client-receipts/apply-credit/", { client: client.value, currency, allocations });
        onDone(`Credit applied. ${money(currency, data.credit)} of credit left.`);
      }
    } catch (e2) {
      setError(apiDetail(e2, mode === "receipt" ? "Couldn't record the payment." : "Couldn't apply the credit."));
    } finally {
      setSaving(false);
    }
  }

  const title = mode === "receipt" ? "Record payment" : "Apply credit";
  const subtitle = mode === "receipt"
    ? "Money received from a client, split across the invoices it pays."
    : "Use money the client has already paid on invoices still owing.";

  return (
    <Modal open={open} onClose={onClose} size="xl" title={title} subtitle={subtitle}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="Client"
            placeholder="Type a client name…"
            value={client?.value ?? ""}
            onChange={(v, opt) => setClient(v ? { value: v, label: opt?.label ?? "Selected client" } : null)}
            endpoint="/api/v1/clients/"
            minSearchLength={1}
            mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
            formatLabel={formatClientName}
            initialOption={client}
            disabled={Boolean(preset)}
            emptyHint="Type a client name to search…"
          />
          <Select label="Currency" value={currency} disabled={Boolean(preset)} onChange={(e) => { setCurrency(e.target.value); setAmount(""); }}>
            <option value="TZS">TZS</option>
            <option value="USD">USD</option>
            <option value="ZMW">ZMW</option>
          </Select>
          {mode === "receipt" && (
            <>
              <Field label="Amount received" type="text" inputMode="decimal" required placeholder={getAmountPlaceholder(currency)}
                value={amount} onChange={(e) => setAmount(maskAmountInput(e.target.value, currency))} />
              <Field label="Date received" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              <Select label="How it was paid" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="bank">Bank transfer</option>
                <option value="mobile">Mobile money</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </Select>
              <Field label="Reference" placeholder="Bank reference or cheque number" value={reference} onChange={(e) => setReference(e.target.value)} />
            </>
          )}
        </div>

        {client && (
          <div className="rounded-xl border border-ink-200">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200 bg-ink-50 px-4 py-2.5">
              <div className="text-sm font-semibold text-ink-800">
                Invoices still owing
                {credit > 0 && <span className="ml-2 font-normal text-ink-500">· credit available {money(currency, credit)}</span>}
              </div>
              {invoices.length > 0 && available > 0 && (
                <button type="button" onClick={spreadOldestFirst} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                  Fill oldest first
                </button>
              )}
            </div>
            {loadingInvoices && <p className="px-4 py-6 text-center text-sm text-ink-400">Loading invoices…</p>}
            {!loadingInvoices && invoices.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-ink-400">
                This client owes nothing in {currency} here.
                {mode === "receipt" && " The whole amount will be kept as the client's credit."}
              </p>
            )}
            {!loadingInvoices && invoices.length > 0 && (
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-100 text-left text-xs font-medium text-ink-500">
                      <th className="px-4 py-2">Invoice</th>
                      <th className="px-4 py-2">Due</th>
                      <th className="px-4 py-2 text-right">Outstanding</th>
                      <th className="px-4 py-2 text-right">Pay now</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b border-ink-100 last:border-0">
                        <td className="px-4 py-2">
                          <span className="font-semibold tabular-nums text-ink-900">{invoice.ref ?? invoice.invoice_number}</span>
                          {invoice.ref && <span className="block text-xs text-ink-500">{invoice.invoice_number}</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 tabular-nums text-ink-600">{shortDate(invoice.due_date)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-ink-800">{money(currency, invoice.outstanding_amount)}</td>
                        <td className="px-4 py-2 text-right">
                          <input
                            type="text" inputMode="decimal" placeholder={getAmountPlaceholder(currency)}
                            aria-label={`Amount for ${invoice.invoice_number}`}
                            value={splits[invoice.id] ?? ""}
                            onChange={(e) => setSplits((s) => ({ ...s, [invoice.id]: maskAmountInput(e.target.value, currency) }))}
                            className="w-32 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-right text-sm tabular-nums text-ink-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {available > 0 && (
              <div className={`border-t border-ink-200 px-4 py-2.5 text-sm ${left < 0 ? "text-error-600" : "text-ink-600"}`}>
                {left < 0
                  ? `${money(currency, -left)} more than ${mode === "receipt" ? "the amount received" : "the credit available"}.`
                  : mode === "receipt"
                    ? left > 0 ? `${money(currency, left)} not put on an invoice — it stays as the client's credit.` : "The whole amount is on invoices."
                    : `${money(currency, left)} of credit will be left.`}
              </div>
            )}
          </div>
        )}

        {mode === "receipt" && (
          <TextArea label="Notes" placeholder="Anything worth remembering about this payment" value={notes} onChange={(e) => setNotes(e.target.value)} />
        )}
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <ModalActions>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} loadingLabel="Saving…" disabled={mode === "credit" && credit <= 0}>
            {mode === "receipt" ? "Record payment" : "Apply credit"}
          </Button>
        </ModalActions>
      </form>
    </Modal>
  );
}
