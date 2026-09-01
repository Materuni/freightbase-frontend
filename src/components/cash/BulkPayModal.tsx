"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { money } from "./money";
import { formatAmountForAPI, maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import type { CashRequest } from "./types";
import { formatCashCategoryLabel } from "@/lib/textFormatting";

const PAYMENT_METHODS = [
  { value: "bank", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "mobile", label: "Mobile money" },
  { value: "cheque", label: "Cheque" },
];

interface Precheck {
  can_process: boolean | null;
  reason: string;
  branch_name?: string;
  branch_id?: string;
  error_code?: string;
}

/**
 * Pay several approved, unpaid requests from the processor's assigned
 * branch in a single transaction — Thosmamis's BulkPaymentModal was the
 * design reference (selected-requests summary list, subtotal, shared
 * charges), rewired against Freightbase's real POST /cash-requests/bulk-pay/,
 * which — unlike Thosmamis's own bulk-pay — genuinely debits the branch and
 * each request's principal (see backend CashRequestViewSet.bulk_pay docstring).
 */
export function BulkPayModal({
  open, onClose, requests, onDone,
}: {
  open: boolean;
  onClose: () => void;
  requests: CashRequest[];
  onDone: () => void;
}) {
  const [method, setMethod] = useState("bank");
  const [charges, setCharges] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [precheck, setPrecheck] = useState<Precheck | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (open) { setMethod("bank"); setCharges(""); setReference(""); setNotes(""); setError(null); setPrecheck(null); }
  }, [open]);

  const firstId = requests[0]?.id;
  useEffect(() => {
    if (!open || !firstId) return;
    let cancelled = false;
    setChecking(true);
    (async () => {
      try {
        const params = new URLSearchParams({ payment_method: method });
        const r = await api.get(`/api/v1/cash-requests/${firstId}/validate-payment/?${params}`);
        if (!cancelled) setPrecheck(r.data);
      } catch {
        if (!cancelled) setPrecheck(null);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, firstId, method]);

  if (!requests.length) return null;
  const currency = requests[0].currency;
  const subtotal = requests.reduce((sum, r) => sum + (Number(r.amount_approved) - Number(r.amount_paid)), 0);
  const chargesNum = charges ? Number(parseAmountFromDisplay(charges)) : 0;
  const total = subtotal + (isNaN(chargesNum) ? 0 : chargesNum);
  const cannotPay = !precheck?.branch_name || precheck.error_code === "NO_BRANCH_ASSIGNED";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/v1/cash-requests/bulk-pay/", {
        cash_requests: requests.map((r) => r.id),
        payment_method: method,
        total_charges: charges ? formatAmountForAPI(charges) : undefined,
        reference_number: reference,
        notes,
      });
      onDone();
      onClose();
    } catch (err: any) {
      const d = err.response?.data;
      if (d?.error_code === "INSUFFICIENT_FUNDS") {
        setError(`Insufficient funds${d.available_amount ? ` — available ${money(d.available_amount, currency)}` : ""}. No request in this batch was paid.`);
      } else if (d?.error_code === "NO_BRANCH_ASSIGNED") {
        setError(d.detail ?? "You must be assigned to a branch to process payments.");
      } else {
        setError(d?.detail ?? "Bulk payment failed. No request in this batch was paid — the action is atomic.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Bulk payment"
      subtitle={`Pay ${requests.length} approved request${requests.length === 1 ? "" : "s"} in a single transaction from your assigned branch.`}>
      <form onSubmit={submit} className="space-y-5">
        <div className="max-h-48 overflow-y-auto rounded-xl border border-ink-200 bg-ink-50 p-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Selected requests ({requests.length})</div>
          <ul className="divide-y divide-ink-200">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-ink-600">{r.request_number} — {formatCashCategoryLabel(r.category_name) || r.description}</span>
                <span className="font-semibold text-ink-800">{money(Number(r.amount_approved) - Number(r.amount_paid), r.currency)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-ink-200 pt-2 text-sm font-bold text-ink-900">
            <span>Subtotal</span><span>{money(subtotal, currency)}</span>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Branch</span>
          <p className="rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-2.5 text-sm font-medium text-ink-800">
            {precheck?.branch_name ?? (checking ? "Looking up your assigned branch…" : "—")}
          </p>
        </div>

        {precheck?.error_code === "NO_BRANCH_ASSIGNED" && (
          <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700">
            {precheck.reason}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
          <Field label="Shared charges (optional)" placeholder="0.00" type="text" inputMode="decimal" value={charges}
            onChange={(e) => setCharges(maskAmountInput(e.target.value, currency))} hint="One fee for the whole batch, e.g. a single bank transfer fee." />
        </div>

        {method === "bank" && (
          <Field label="Reference number (optional)" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Bank transaction reference" />
        )}

        {chargesNum > 0 && (
          <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700">
            Total to debit from branch: {money(total, currency)}
          </p>
        )}

        <TextArea label="Notes (optional)" placeholder="Add a note for this batch (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />

        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} disabled={cannotPay}>
            Pay {requests.length} request{requests.length === 1 ? "" : "s"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
