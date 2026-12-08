"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatAmountForAPI, getAmountPlaceholder, maskAmountInput } from "@/lib/amountFormatting";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { ConfirmActionDialog } from "@/components/ConfirmActionDialog";
import { SearchableSelect } from "@/components/SearchableSelect";
import { DatePicker } from "@/components/form/DatePicker";
import { apiDetail, money, type BillingKind } from "@/components/billing/types";

interface OpenInvoice {
  id: string;
  invoice_number: string;
  ref: string | null;
  invoice_date: string;
  due_date: string | null;
  outstanding_amount: string;
}

export interface PaymentPreset {
  client: { value: string; label: string };
  currency: string;
  /** The invoice this payment is for; it is listed (and filled) first. */
  invoiceId?: string;
}

const METHODS = [
  { value: "bank", label: "Bank transfer" },
  { value: "mobile", label: "Mobile money" },
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const num = (display: string | undefined) => {
  const n = Number(formatAmountForAPI(display || "0"));
  return Number.isFinite(n) ? n : 0;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Thosmamis RecordPaymentModal: money received from a client, put on the
 * invoices it pays. From a file, trip or invoice the amount goes on that
 * record's invoices by itself (oldest first), nothing typed twice; the
 * client's other open invoices are only shown when asked for. Whatever is
 * left over stays as the client's credit. "credit" spends that credit.
 */
export function RecordPaymentModal({
  open, mode, kind, preset, ownInvoiceIds, recordKind = kind === "clearance" ? "file" : "trip", onClose, onDone,
}: {
  open: boolean;
  mode: "receipt" | "credit";
  kind: BillingKind;
  /** Who paid and in what currency. Without it the window asks first. */
  preset?: PaymentPreset | null;
  /** This file's / trip's invoices: listed first, the rest hidden until asked for. */
  ownInvoiceIds?: string[];
  recordKind?: "file" | "trip" | "invoice";
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [step, setStep] = useState<"who" | "form" | "confirm">("form");
  const [client, setClient] = useState<{ value: string; label: string } | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [form, setForm] = useState({ amount: "", date: today(), method: "bank", reference: "", notes: "" });
  const [invoices, setInvoices] = useState<OpenInvoice[]>([]);
  const [credit, setCredit] = useState(0);
  const [splits, setSplits] = useState<Record<string, string>>({});
  const [showOthers, setShowOthers] = useState(false);
  /** Splits follow the amount until someone edits one by hand. */
  const [manual, setManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per opening: pressing Record twice records once.
  const saveKey = useRef("");

  // Keyed by value: callers pass a fresh array each render.
  const ownKey = [...(ownInvoiceIds ?? []), preset?.invoiceId ?? ""].filter(Boolean).join(",");
  const mine = useMemo(() => new Set(ownKey ? ownKey.split(",") : []), [ownKey]);

  useEffect(() => {
    if (!open) return;
    saveKey.current = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setClient(preset?.client ?? null);
    setCurrency(preset?.currency ?? "USD");
    setStep(preset ? "form" : "who");
    setForm({ amount: "", date: today(), method: "bank", reference: "", notes: "" });
    setInvoices([]); setSplits({}); setCredit(0); setError(null);
    setManual(false);
    setShowOthers(mine.size === 0);
  }, [open, preset, mine]);

  useEffect(() => {
    if (!open || step === "who" || !client) return;
    let live = true;
    setLoading(true);
    api.get("/api/v1/client-receipts/open-invoices/", { params: { client: client.value, currency, source: kind } })
      .then(({ data }) => {
        if (!live) return;
        const rows: OpenInvoice[] = [...(data.invoices ?? [])];
        rows.sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)));
        setInvoices(rows);
        setCredit(Number(data.credit || 0));
      })
      .catch((e) => { if (live) setError(apiDetail(e, "Couldn't load the client's open invoices.")); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [open, step === "who", client, currency, kind, mine]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = showOthers ? invoices : invoices.filter((i) => mine.has(i.id));
  const others = invoices.filter((i) => !mine.has(i.id));
  const available = mode === "credit" ? credit : num(form.amount);
  const totalSplit = round2(invoices.reduce((s, i) => s + num(splits[i.id]), 0));
  const stillOwed = round2(shown.reduce((s, i) => s + Math.max(Number(i.outstanding_amount) - num(splits[i.id]), 0), 0));
  const left = round2(available - totalSplit);
  const overInvoice = invoices.find((i) => num(splits[i.id]) > Number(i.outstanding_amount) + 0.001);

  // The money goes on the shown invoices, oldest first, until it runs out.
  useEffect(() => {
    if (!open || manual || loading) return;
    let pool = available;
    const next: Record<string, string> = {};
    [...shown].sort((a, b) => a.invoice_date.localeCompare(b.invoice_date)).forEach((i) => {
      const take = round2(Math.min(pool, Number(i.outstanding_amount)));
      if (take > 0) { next[i.id] = maskAmountInput(String(take), currency); pool = round2(pool - take); }
    });
    setSplits(next);
  }, [open, available, showOthers, invoices, manual, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const allocations = invoices
    .filter((i) => num(splits[i.id]) > 0)
    .map((i) => ({ invoice: i.id, amount: formatAmountForAPI(splits[i.id]) }));
  const canContinue = !loading && !overInvoice && left >= -0.001
    && (mode === "credit" ? allocations.length > 0 : num(form.amount) > 0 && Boolean(form.date));

  async function save() {
    if (!client) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === "receipt") {
        const { data } = await api.post("/api/v1/client-receipts/", {
          client: client.value, currency, amount: formatAmountForAPI(form.amount), receipt_date: form.date,
          payment_method: form.method, reference: form.reference.trim(), notes: form.notes.trim(), allocations,
          // In the body like every other Pay button: a custom header is refused by the browser (CORS).
          idempotency_key: saveKey.current,
        });
        const unused = Number(data.unallocated || 0);
        onDone(`Payment ${data.receipt_number} recorded — ${money(currency, data.amount)}`
          + (unused > 0 ? `, ${money(currency, unused)} kept as client credit.` : "."));
      } else {
        await api.post("/api/v1/client-receipts/apply-credit/", { client: client.value, currency, allocations });
        onDone(`Credit of ${money(currency, totalSplit)} applied.`);
      }
    } catch (e) {
      setError(apiDetail(e, mode === "receipt" ? "Couldn't record the payment." : "Couldn't apply the credit."));
      setStep("form");
    } finally {
      setSaving(false);
    }
  }

  const label = (i: OpenInvoice) => (i.ref && !mine.has(i.id) ? `${i.invoice_number} · ${i.ref}` : i.invoice_number);
  const subtitle = mode === "credit"
    ? `${money(currency, credit)} received earlier is not on any invoice yet. Put it on the invoices below.`
    : mine.size
      ? `Money received from the client for this ${recordKind}. Anything above what is owed stays as client credit.`
      : "Money received from the client. It goes on their open invoices; anything left stays as credit.";

  if (step === "who") {
    return (
      <Modal open={open} onClose={onClose} size="sm" title="Record payment" subtitle="Who paid, and in which currency.">
        <div className="space-y-4">
          <SearchableSelect
            label="Client" placeholder="Type a client name…"
            value={client?.value ?? ""}
            onChange={(v, opt) => setClient(v ? { value: v, label: opt?.label ?? "Selected client" } : null)}
            endpoint="/api/v1/clients/" minSearchLength={1}
            mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
            formatLabel={formatClientName} initialOption={client}
            emptyHint="Type a client name to search…"
          />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="USD">USD</option><option value="TZS">TZS</option><option value="ZMW">ZMW</option>
          </Select>
        </div>
        <ModalActions>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={!client} onClick={() => setStep("form")}>Continue</Button>
        </ModalActions>
      </Modal>
    );
  }

  return (
    <>
      <Modal open={open && step === "form"} onClose={() => !saving && onClose()} size="lg"
        title={mode === "credit" ? "Apply client credit" : "Record payment"} subtitle={subtitle}>
        {client && !preset ? (
          <p className="-mt-1 mb-4 text-sm text-ink-600">
            {formatClientName(client.label) || client.label} · {currency}{" "}
            <button type="button" className="ml-1 text-xs font-medium text-brand-600 hover:text-brand-700" onClick={() => setStep("who")}>Change</button>
          </p>
        ) : null}

        {mode === "receipt" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={`Amount received (${currency})`} type="text" inputMode="decimal" required autoFocus
              placeholder={getAmountPlaceholder(currency)} value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: maskAmountInput(e.target.value, currency) }))} />
            {/* The app's calendar picker, as on the other payment forms. */}
            <DatePicker id="rc_date" label="Date received" required value={form.date} maxDate={today()}
              onValueChange={(v) => setForm((f) => ({ ...f, date: v }))} placeholder="Select the date" />
            <Select label="Method" value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}>
              {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
            <Field label="Reference" placeholder="Bank ref, cheque no." value={form.reference}
              onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} />
          </div>
        ) : null}

        <h4 className="mt-5 text-sm font-semibold text-ink-800">{shown.length > 1 ? "Goes to" : "Pays"}</h4>
        <div className="mt-2 rounded-lg border border-ink-200">
          {loading ? (
            <p className="px-4 py-3 text-sm text-ink-500">Loading…</p>
          ) : shown.length ? (
            <ul className="max-h-56 divide-y divide-ink-100 overflow-y-auto">
              {shown.map((i) => {
                const over = num(splits[i.id]) > Number(i.outstanding_amount) + 0.001;
                return (
                  <li key={i.id} className="flex items-center gap-4 px-4 py-2.5">
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
                      <span className="font-medium text-ink-900">{label(i)}</span>
                      <span className="text-xs text-ink-500">· Outstanding {money(currency, i.outstanding_amount)}</span>
                    </div>
                    {showOthers && shown.length > 1 ? (
                      // Several invoices: say how much goes to each.
                      <input
                        type="text" inputMode="decimal" placeholder={getAmountPlaceholder(currency)}
                        aria-label={`Amount for ${i.invoice_number}`}
                        value={splits[i.id] ?? ""}
                        onChange={(e) => { setManual(true); setSplits((s) => ({ ...s, [i.id]: maskAmountInput(e.target.value, currency) })); }}
                        className={`w-36 rounded-lg border bg-white px-3 py-1.5 text-right text-sm tabular-nums text-ink-900 outline-none focus:ring-2 ${over ? "border-error-400 focus:ring-error-500/20" : "border-ink-200 focus:border-brand-500 focus:ring-brand-500/20"}`}
                      />
                    ) : (
                      // One invoice: the amount goes on it — nothing to type twice.
                      <span className="pl-4 text-sm font-semibold tabular-nums text-ink-900">{money(currency, num(splits[i.id]))}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-ink-500">
              {mine.size ? `Nothing open on this ${recordKind}.` : `No open invoices in ${currency} for this client.`}
              {mode === "receipt" ? " The payment is kept as client credit." : ""}
            </p>
          )}
        </div>
        {!loading && mine.size > 0 && others.length > 0 ? (
          <button type="button" className="mt-2 text-xs font-medium text-brand-600 hover:text-brand-700"
            onClick={() => { setShowOthers((v) => !v); setManual(false); }}>
            {showOthers ? `Only this ${recordKind}` : `This payment also covers other invoices of the client (${others.length} open)`}
          </button>
        ) : null}

        {mode === "receipt" ? (
          <div className="mt-4">
            <TextArea label="Notes (optional)" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
          </div>
        ) : null}
        {error ? <p className="mt-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p> : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
          <p className="text-sm text-ink-600">
            {left < -0.001 ? (
              <span className="font-medium text-error-600">{money(currency, -left)} more than available</span>
            ) : totalSplit <= 0 ? null : (
              <>
                {stillOwed > 0.001 ? (
                  <>Partial payment · Outstanding after this <span className="font-semibold tabular-nums text-warning-700">{money(currency, stillOwed)}</span></>
                ) : (
                  <span className="font-medium text-success-600">{shown.length > 1 ? "Invoices paid in full" : "Invoice paid in full"}</span>
                )}
                {left > 0.001 ? (
                  <> · {mode === "credit" ? "credit left" : "kept as client credit"} <span className="font-semibold tabular-nums text-ink-900">{money(currency, left)}</span></>
                ) : null}
              </>
            )}
          </p>
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="button" disabled={!canContinue} onClick={() => setStep("confirm")}>Continue</Button>
          </div>
        </div>
      </Modal>

      <ConfirmActionDialog
        open={open && step === "confirm"}
        onClose={() => !saving && setStep("form")}
        onConfirm={() => void save()}
        loading={saving}
        title={mode === "credit" ? "Confirm credit" : "Confirm payment"}
        question={mode === "credit" ? "Apply this credit?" : "Record this payment?"}
        confirmLabel={mode === "credit" ? "Apply credit" : "Record payment"}
      >
        <dl className="space-y-2 rounded-lg bg-ink-50 px-4 py-3 text-sm">
          {client ? (
            <div className="flex justify-between gap-4"><dt className="text-ink-500">Client</dt><dd className="text-right text-ink-900">{formatClientName(client.label) || client.label}</dd></div>
          ) : null}
          {mode === "receipt" ? (
            <>
              <div className="flex justify-between gap-4"><dt className="text-ink-500">Received</dt><dd className="font-semibold tabular-nums text-ink-900">{money(currency, num(form.amount))}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-ink-500">Date · method</dt>
                <dd className="text-right text-ink-900">{[form.date, METHODS.find((m) => m.value === form.method)?.label, form.reference.trim()].filter(Boolean).join(" · ")}</dd></div>
            </>
          ) : null}
          {invoices.filter((i) => num(splits[i.id]) > 0).map((i) => (
            <div key={i.id} className="flex justify-between gap-4"><dt className="text-ink-500">{label(i)}</dt><dd className="tabular-nums text-ink-900">{money(currency, num(splits[i.id]))}</dd></div>
          ))}
          {stillOwed > 0.001 ? (
            <div className="flex justify-between gap-4"><dt className="text-ink-500">Outstanding after this</dt><dd className="tabular-nums text-warning-700">{money(currency, stillOwed)}</dd></div>
          ) : null}
          {left > 0.001 ? (
            <div className="flex justify-between gap-4"><dt className="text-ink-500">{mode === "credit" ? "Credit left" : "Kept as client credit"}</dt><dd className="tabular-nums text-ink-900">{money(currency, left)}</dd></div>
          ) : null}
        </dl>
      </ConfirmActionDialog>
    </>
  );
}
