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
        if (charges) params.set("transaction_charges", formatAmountForAPI(charges));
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
        transaction_charges: charges ? formatAmountForAPI(charges) : undefined,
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

  const showPrecheckBanner = precheck && precheck.can_process === false;
  const showPrecheckOk = precheck && precheck.can_process === true && !checking;
  const debitsBranch = method === "cash" || method === "mobile";
  const cannotPay = !precheck || precheck.can_process !== true || precheck.error_code === "NO_BRANCH_ASSIGNED";

  return (
    <>
      <Modal open={open && !confirmOpen} onClose={closeAll} title="Record payment"
        subtitle={`Pay the remaining ${money(remaining, request.currency)} from your assigned branch.`}>
        <form onSubmit={requestConfirm} className="space-y-5">
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-ink-50 p-4">
            <SummaryItem label="Request">{request.request_number}</SummaryItem>
            <SummaryItem label="Approved">{money(request.amount_approved, request.currency)}</SummaryItem>
            <SummaryItem label="Already paid">{money(request.amount_paid, request.currency)}</SummaryItem>
            <SummaryItem label="Remaining">{money(remaining, request.currency)}</SummaryItem>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Branch</span>
            <p className="rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-2.5 text-sm font-medium text-ink-800">
              {precheck?.branch_name ?? (checking ? "Looking up your assigned branch…" : "—")}
            </p>
            {debitsBranch && precheck?.available_balance && (
              <p className="mt-1 text-xs text-ink-400">Available {money(precheck.available_balance, request.currency)}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
            <Field label={`Amount (${request.currency})`} placeholder="0.00" type="text" inputMode="decimal"
              value={amount} onChange={(e) => setAmount(maskAmountInput(e.target.value, request.currency))} required />
          </div>

          <Field label="Transaction charges (optional)" placeholder="0.00" type="text" inputMode="decimal" value={charges}
            onChange={(e) => setCharges(maskAmountInput(e.target.value, request.currency))} hint="Added on top of the amount when debiting the branch." />

          <div className="text-xs">
            {checking && <p className="text-ink-400">Checking branch balance…</p>}
            {showPrecheckOk && (
              <p className="rounded-lg bg-success-50 px-3 py-2 font-medium text-success-700">
                {precheck!.reason}{precheck!.available_balance ? ` — available ${money(precheck!.available_balance, request.currency)}.` : ""}
              </p>
            )}
            {showPrecheckBanner && (
              <p className="rounded-lg bg-warning-50 px-3 py-2 font-medium text-warning-700">
                {precheck!.reason}
                {precheck!.max_payable_amount && Number(precheck!.max_payable_amount) > 0 && (
                  <>
                    {" "}
                    <button type="button" onClick={() => setAmount(formatAmountForDisplay(precheck!.max_payable_amount!, request.currency))} className="underline">
                      Pay max payable ({money(precheck!.max_payable_amount, request.currency)}) instead
                    </button>
                  </>
                )}
              </p>
            )}
          </div>

          <TextArea label="Notes (optional)" placeholder="Add a note for this payment (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />

          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={closeAll}>Cancel</Button>
            <Button type="submit" disabled={cannotPay}>Review payment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={open && confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={submitPayment}
        title="Confirm payment"
        subtitle={request.request_number}
        question="Process this payment from your assigned branch?"
        confirmLabel="Process payment"
        loading={saving}
      >
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-ink-50 p-4 text-sm">
          <SummaryItem label="Branch">{precheck?.branch_name ?? "—"}</SummaryItem>
          <SummaryItem label="Method">{paymentMethodLabel(method)}</SummaryItem>
          <SummaryItem label="Amount">{money(parseAmountFromDisplay(amount) || "0", request.currency)}</SummaryItem>
          <SummaryItem label="Charges">{charges ? money(parseAmountFromDisplay(charges), request.currency) : "—"}</SummaryItem>
        </div>
        {notes && <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-ink-700">{notes}</p>}
        {error && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-error-700">{error}</p>}
      </ConfirmModal>
    </>
  );
}
