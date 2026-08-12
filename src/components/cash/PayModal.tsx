"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select, SummaryItem } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { BranchPicker } from "@/components/BranchPicker";
import { IconCash } from "@/components/icons";
import { money } from "./money";
import type { CashRequest } from "./types";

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
}

/**
 * Records a payment against an approved cash request — calls the real
 * POST /cash-requests/<id>/pay/ (the endpoint the previous UI's
 * `/record_payment/` call 404'd against; that path was never real). Adds a
 * live affordability check via GET .../validate-payment/, an advisory
 * endpoint the backend already has and Thosmamis has no equivalent of —
 * surfacing it here is a genuine improvement on the reference UI, not just
 * a port.
 */
export function PayModal({
  open, onClose, request, onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const remaining = request ? Number(request.amount_approved) - Number(request.amount_paid) : 0;
  const [branch, setBranch] = useState<string | null>(null);
  const [method, setMethod] = useState("cash");
  const [amount, setAmount] = useState("");
  const [charges, setCharges] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [precheck, setPrecheck] = useState<Precheck | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (open && request) {
      setBranch(null);
      setMethod(request.preferred_payment_method || "cash");
      setAmount(String(remaining > 0 ? remaining : ""));
      setCharges("");
      setNotes("");
      setError(null);
      setPrecheck(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.id]);

  // Live affordability check — debounced, advisory only (see backend
  // validate-payment docstring: the balance can move between this GET and
  // the real POST, so the pay() call below still handles InsufficientBalance
  // itself; this is UX, not the enforcement).
  useEffect(() => {
    if (!open || !request) return;
    const t = setTimeout(async () => {
      setChecking(true);
      try {
        const params = new URLSearchParams({ payment_method: method });
        if (branch) params.set("branch", branch);
        if (amount) params.set("amount", amount);
        if (charges) params.set("transaction_charges", charges);
        const r = await api.get(`/api/v1/cash-requests/${request.id}/validate-payment/?${params}`);
        setPrecheck(r.data);
      } catch {
        setPrecheck(null);
      } finally {
        setChecking(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [open, request, branch, method, amount, charges]);

  if (!request) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/cash-requests/${request!.id}/pay/`, {
        branch, payment_method: method, amount, transaction_charges: charges || undefined, notes,
      });
      onDone();
      onClose();
    } catch (err: any) {
      const d = err.response?.data;
      if (d?.error_code === "INSUFFICIENT_FUNDS") {
        setError(`Insufficient funds — available ${money(d.available_amount, request!.currency)}, max payable ${money(d.max_payable_amount, request!.currency)}.`);
      } else {
        setError(d?.detail ?? "Payment failed.");
      }
    } finally {
      setSaving(false);
    }
  }

  const showPrecheckBanner = precheck && precheck.can_process === false;
  const showPrecheckOk = precheck && precheck.can_process === true && !checking;

  return (
    <Modal open={open} onClose={onClose} title="Record payment" icon={<IconCash className="h-4 w-4" />}
      subtitle={`Remaining balance: ${money(remaining, request.currency)}`}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-ink-50 p-4">
          <SummaryItem label="Request">{request.request_number}</SummaryItem>
          <SummaryItem label="Approved">{money(request.amount_approved, request.currency)}</SummaryItem>
          <SummaryItem label="Already paid">{money(request.amount_paid, request.currency)}</SummaryItem>
          <SummaryItem label="Remaining">{money(remaining, request.currency)}</SummaryItem>
        </div>

        <BranchPicker value={branch} onChange={setBranch} required label="Paying branch" />

        <div className="grid grid-cols-2 gap-3">
          <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
          <Field label={`Amount (${request.currency})`} type="number" step="0.01" min="0" max={remaining}
            value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>

        <Field label="Transaction charges (optional)" type="number" step="0.01" min="0" value={charges}
          onChange={(e) => setCharges(e.target.value)} hint="Added on top of the amount when debiting the branch." />

        {branch && (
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
                    <button type="button" onClick={() => setAmount(precheck!.max_payable_amount!)} className="underline">
                      Pay max payable ({money(precheck!.max_payable_amount, request.currency)}) instead
                    </button>
                  </>
                )}
              </p>
            )}
          </div>
        )}

        <TextArea label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />

        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} disabled={!branch}>Confirm payment</Button>
        </div>
      </form>
    </Modal>
  );
}
