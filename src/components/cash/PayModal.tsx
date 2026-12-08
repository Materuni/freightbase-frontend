"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select, SummaryItem } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { paymentMethodLabel } from "./formatters";
import { money } from "./money";
import { formatAmountForAPI, formatAmountForDisplay, maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import type { CashRequest } from "./types";
import { formatCashCategoryLabel } from "@/lib/textFormatting";
import { usePaymentKey } from "@/lib/paymentKey";

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "cheque", label: "Cheque" },
  { value: "mobile", label: "Mobile money" },
];

interface Precheck {
  can_process: boolean | null;
  can_process_partial?: boolean;
  reason: string;
  required_amount?: string;
  available_balance?: string;
  max_payable_amount?: string;
  skips_branch_balance_check?: boolean;
  branch_name?: string;
  branch_id?: string;
  error_code?: string;
}

export function PayModal({
  open, onClose, request, onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const remaining = request ? Number(request.amount_approved) - Number(request.amount_paid) : 0;
  const [method, setMethod] = useState("cash");
  const [amount, setAmount] = useState("");
  const [charges, setCharges] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [precheck, setPrecheck] = useState<Precheck | null>(null);
  const [checking, setChecking] = useState(false);
  const paymentKey = usePaymentKey(open && request ? request.id : null);

  useEffect(() => {
    if (open && request) {
      setMethod(request.preferred_payment_method || "cash");
      setAmount(remaining > 0 ? formatAmountForDisplay(remaining, request.currency) : "");
      setCharges("");
      setNotes("");
      setConfirmOpen(false);
      setError(null);
      setPrecheck(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.id]);

  useEffect(() => {
    if (!open || !request) return;
    const t = setTimeout(async () => {
      setChecking(true);
      try {
        const params = new URLSearchParams({ payment_method: method });
        if (amount) params.set("amount", formatAmountForAPI(amount));
        if (charges && method !== "cash") params.set("transaction_charges", formatAmountForAPI(charges));
        const r = await api.get(`/api/v1/cash-requests/${request.id}/validate-payment/?${params}`);
        setPrecheck(r.data);
      } catch {
        setPrecheck(null);
      } finally {
        setChecking(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [open, request, method, amount, charges]);

  if (!request) return null;

  function closeAll() {
    setConfirmOpen(false);
    onClose();
  }

  function requestConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmOpen(true);
  }

  async function submitPayment() {
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/pay/`, {
        payment_method: method,
        amount: formatAmountForAPI(amount),
        transaction_charges: method !== "cash" && charges ? formatAmountForAPI(charges) : undefined,
        notes,
        idempotency_key: paymentKey,
      });
      setConfirmOpen(false);
      onDone();
      onClose();
    } catch (err: any) {
      const d = err.response?.data;
      if (d?.error_code === "INSUFFICIENT_FUNDS") {
        setError(`Insufficient funds — available ${money(d.available_amount, request!.currency)}, max payable ${money(d.max_payable_amount, request!.currency)}.`);
      } else if (d?.error_code === "NO_BRANCH_ASSIGNED") {
        setError(d.detail ?? "You must be assigned to a branch to process payments.");
      } else {
        setError(d?.detail ?? "Payment failed.");
      }
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const debitsBranch = method === "cash" || method === "mobile";
  // A transaction fee only exists when money goes through a provider: never on cash.
  const hasFee = method !== "cash";
  const cannotPay = !precheck || precheck.can_process !== true || precheck.error_code === "NO_BRANCH_ASSIGNED";
  const partialOk = precheck?.can_process === false && precheck.error_code === "INSUFFICIENT_FUNDS" && Number(precheck.max_payable_amount ?? 0) > 0;
  const principal = Number(parseAmountFromDisplay(amount) || 0);
  const fee = hasFee ? Number(parseAmountFromDisplay(charges) || 0) : 0;
  const paid = Number(request.amount_paid || 0);

  return (
    <>
      <Modal open={open && !confirmOpen} onClose={closeAll} title="Process Payment"
        subtitle={`The ${formatCashCategoryLabel(request.category_name) || "cash"} request can be paid in full or in part.`}>
        <form onSubmit={requestConfirm} className="space-y-3">
          {precheck?.can_process === false && (
            <div className={`rounded-lg border px-3 py-2 text-xs ${partialOk ? "border-warning-100 bg-warning-50 text-warning-700" : "border-error-100 bg-error-50 text-error-700"}`}>
              <p className="font-semibold">{partialOk ? "Partial payment available" : "Cannot process"}</p>
              <p className="mt-0.5 leading-snug">
                {partialOk ? (
                  <>
                    You can pay up to {money(precheck.max_payable_amount!, request.currency)} from the branch this time.{" "}
                    <button type="button" className="font-semibold underline"
                      onClick={() => setAmount(formatAmountForDisplay(precheck.max_payable_amount!, request.currency))}>
                      Use that amount
                    </button>, or switch to bank transfer for the full remainder.
                  </>
                ) : precheck.reason}
              </p>
            </div>
          )}

          {/* Thosmamis PaymentSummary: what is still owed, and where it is paid from. */}
          <div className="rounded-lg border border-ink-200/90 bg-ink-50/90 px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink-500">Still to pay</span>
              <span className="text-lg font-semibold tabular-nums text-ink-900">{money(remaining, request.currency)}</span>
            </div>
            {paid > 0 ? (
              <p className="text-right text-[11px] tabular-nums text-ink-500">Paid {money(paid, request.currency)} of {money(request.amount_approved, request.currency)}</p>
            ) : null}
            <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-ink-200/70 pt-2 text-sm">
              <span className="min-w-0 truncate text-ink-500">
                From <span className="font-medium text-ink-900">{precheck?.branch_name ?? (checking ? "your branch…" : "—")}</span>
              </span>
              <span className="shrink-0 tabular-nums text-ink-700">
                {debitsBranch && precheck?.available_balance ? money(precheck.available_balance, request.currency) : ""}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Payment method" value={method} onChange={(e) => { setMethod(e.target.value); if (e.target.value === "cash") setCharges(""); }}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Amount (this payment)</span>
              <div className="relative">
                <input type="text" inputMode="decimal" required placeholder="0.00" value={amount}
                  onChange={(e) => setAmount(maskAmountInput(e.target.value, request.currency))}
                  className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 pr-28 text-sm font-medium text-ink-800 shadow-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-ink-400">
                  Up to {money(remaining, request.currency)}
                </span>
              </div>
            </div>
          </div>

          {hasFee && (
            <Field label="Transaction fee (optional)" placeholder="0.00" type="text" inputMode="decimal" value={charges}
              onChange={(e) => setCharges(maskAmountInput(e.target.value, request.currency))}
              hint={principal > 0 || fee > 0 ? `Total debit this payment: ${money(principal + fee, request.currency)}` : undefined} />
          )}

          <TextArea label="Notes (optional)" placeholder="Optional notes…" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />

          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-ink-100 pt-3">
            <Button type="button" variant="ghost" onClick={closeAll}>Cancel</Button>
            <Button type="submit" disabled={cannotPay || checking}>Continue</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={open && confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitPayment}
        title="Confirm payment"
        question="Process this payment from your assigned branch?"
        confirmLabel="Process Payment"
        loading={saving}
      >
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-ink-50 p-4 text-sm">
          <SummaryItem label="Branch">{precheck?.branch_name ?? "—"}</SummaryItem>
          <SummaryItem label="Method">{paymentMethodLabel(method)}</SummaryItem>
          <SummaryItem label="Amount">{money(parseAmountFromDisplay(amount) || "0", request.currency)}</SummaryItem>
          {hasFee ? <SummaryItem label="Transaction fee">{charges ? money(parseAmountFromDisplay(charges), request.currency) : "—"}</SummaryItem> : null}
        </div>
        {notes && <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-ink-700">{notes}</p>}
        {error && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-error-700">{error}</p>}
      </ConfirmModal>
    </>
  );
}
