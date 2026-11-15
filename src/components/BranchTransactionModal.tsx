"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import { BranchPicker } from "@/components/BranchPicker";
import { formatBranchMoney, parseApiError, type Branch, methodLabel } from "@/components/branches/types";
import { formatAmountForAPI, maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";

const CURRENCIES = [
  { value: "TZS", label: "TZS — Tanzanian Shilling" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "ZMW", label: "ZMW — Zambian Kwacha" },
];

interface BranchTransactionModalProps {
  type: "deposit" | "transfer";
  sourceBranchId: string;
  branch?: Pick<Branch, "balance_tzs" | "balance_usd" | "balance_kwacha" | "name"> | null;
  onClose: () => void;
  onDone: () => void;
}

const PAYMENT_METHODS = ["cash", "bank", "mobile", "cheque"];

export function BranchTransactionModal({ type, sourceBranchId, branch, onClose, onDone }: BranchTransactionModalProps) {
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState("cash");
  const [destination, setDestination] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStep("form");
    setAmount("");
    setCurrency("TZS");
    setDescription("");
    setDestination(null);
    setError(null);
  }, [type, sourceBranchId]);

  function validate(): string | null {
    if (Number(parseAmountFromDisplay(amount)) <= 0) return "Amount must be greater than zero.";
    if (type === "transfer" && !destination) return "Choose a destination branch.";
    if (type === "transfer" && destination === sourceBranchId) return "Source and destination must differ.";
    return null;
  }

  function goConfirm(e: React.FormEvent) {
    e.preventDefault();
    const msg = validate();
    if (msg) { setError(msg); return; }
    setError(null);
    setStep("confirm");
  }

  async function submit() {
    const msg = validate();
    if (msg) { setError(msg); setStep("form"); return; }
    setBusy(true);
    setError(null);
    try {
      if (type === "deposit") {
        await api.post(`/api/v1/branches/${sourceBranchId}/deposits/`, { amount: formatAmountForAPI(amount), currency, description, payment_method: method });
      } else {
        await api.post(`/api/v1/branches/${sourceBranchId}/transfers/`, { amount: formatAmountForAPI(amount), currency, description, payment_method: method, destination_branch: destination });
      }
      onDone();
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.toLowerCase().includes("insufficient")) {
        setError(`Insufficient ${currency} balance — check available funds before submitting.`);
      } else {
        setError(parsed);
      }
      setStep("form");
    } finally {
      setBusy(false);
    }
  }

  const title = type === "deposit" ? "New deposit" : "New transfer";

  return (
    <Modal open onClose={onClose} title={step === "confirm" ? `Confirm ${type}` : title}
      subtitle={step === "confirm"
        ? "Review the amounts below before submitting for Finance approval."
        : type === "deposit"
          ? "Add funds to this branch. Finance must approve before the balance changes."
          : "Move funds to another branch. Finance must approve before balances change."}>
      {step === "form" ? (
        <form onSubmit={goConfirm} className="space-y-4">
          {branch && (
            <div className="rounded-xl bg-ink-50 px-4 py-3 text-sm">
              <div className="font-semibold text-ink-800">{branch.name} — current balances</div>
              <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-ink-600">
                <span>{formatBranchMoney(branch.balance_tzs, "TZS")}</span>
                <span>{formatBranchMoney(branch.balance_usd, "USD")}</span>
                <span>{formatBranchMoney(branch.balance_kwacha, "ZMW")}</span>
              </div>
            </div>
          )}
          {type === "transfer" && (
            <BranchPicker label="Destination branch" value={destination} onChange={setDestination}
              onlyAccessible={false} exclude={sourceBranchId} required />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount" placeholder="0.00" type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(maskAmountInput(e.target.value, currency))} required />
            <Select label="Currency" value={currency} onChange={(e) => {
              const next = e.target.value;
              setCurrency(next);
              if (amount) setAmount(maskAmountInput(amount, next));
            }}>
              {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </div>
          <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{methodLabel(m)}</option>)}
          </Select>
          <TextArea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional note for approvers" />
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">Review</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            Balances will not change until Head of Finance approves this {type}.
          </p>
          <div className="rounded-xl border border-ink-100 p-4 text-sm space-y-2">
            <div className="flex justify-between"><span className="text-ink-500">Amount</span><span className="font-bold text-ink-900">{formatBranchMoney(parseAmountFromDisplay(amount), currency)}</span></div>
            <div className="flex justify-between"><span className="text-ink-500">Method</span><span className="font-medium text-ink-800">{methodLabel(method)}</span></div>
            {type === "transfer" && destination && (
              <div className="flex justify-between"><span className="text-ink-500">Destination</span><span className="font-medium text-ink-800">Selected branch</span></div>
            )}
            {description && <div className="flex justify-between gap-4"><span className="text-ink-500 shrink-0">Note</span><span className="text-ink-700 text-right">{description}</span></div>}
          </div>
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <ModalQuestion>Submit this {type} for Finance approval?</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setStep("form")}>Back</Button>
            <Button onClick={submit} loading={busy}>Confirm &amp; submit</Button>
          </ModalActions>
        </div>
      )}
    </Modal>
  );
}
