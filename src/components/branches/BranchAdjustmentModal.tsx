"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Select, TextArea } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { AmountInput } from "@/components/finance/AmountInput";
import { parseAmountFromDisplay } from "@/lib/amountFormatting";
import { formatBranchMoney, type Branch } from "@/components/branches/types";

const FIELD = { TZS: "balance_tzs", USD: "balance_usd", ZMW: "balance_kwacha" } as const;

/**
 * Request a correction to a branch balance (Thosmamis BranchAdjustmentModal):
 * a count that came up short, a payment recorded twice, money found. Like a
 * deposit it waits for the Finance HOD's approval -- nothing moves until then --
 * and the reason is kept as the audit trail for why the balance changed.
 */
export function BranchAdjustmentModal({ branch, open, onClose, onDone }: {
  branch: Branch;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [direction, setDirection] = useState<"up" | "down">("up");
  const [currency, setCurrency] = useState<keyof typeof FIELD>("TZS");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) { setDirection("up"); setCurrency("TZS"); setAmount(""); setReason(""); setStep("form"); setError(null); }
  }, [open]);

  const held = Number(branch[FIELD[currency]] ?? 0) || 0;
  const value = Number(parseAmountFromDisplay(amount)) || 0;
  const after = direction === "up" ? held + value : held - value;

  function review(e: React.FormEvent) {
    e.preventDefault();
    if (!(value > 0)) return setError("Enter the amount.");
    if (!reason.trim()) return setError("Give the reason — it stays on the record.");
    if (direction === "down" && value > held) return setError(`${branch.name} holds only ${formatBranchMoney(held, currency)}.`);
    setError(null); setStep("confirm");
  }

  async function submit() {
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/branches/${branch.id}/adjustments/`, {
        currency, direction, amount: parseAmountFromDisplay(amount), reason: reason.trim(),
      });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Couldn't request the adjustment.");
      setStep("form");
    } finally {
      setBusy(false);
    }
  }

  const dirBtn = (d: "up" | "down", text: string) => (
    <button type="button" aria-pressed={direction === d} onClick={() => setDirection(d)}
      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition ${direction === d
        ? d === "up" ? "border-success-300 bg-success-50 text-success-700" : "border-error-300 bg-error-50 text-error-700"
        : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"}`}>
      {text}
    </button>
  );

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="Adjust balance"
      subtitle={`Correct ${branch.name}'s balance. The Finance HOD approves it before anything moves.`}>
      {step === "form" ? (
        <form onSubmit={review} className="space-y-4">
          <div className="flex gap-2">{dirBtn("up", "Increase")}{dirBtn("down", "Decrease")}</div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value as keyof typeof FIELD)}>
              <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
            </Select>
            <AmountInput label="Amount" currency={currency} value={amount} onValueChange={setAmount}
              hint={`Holds ${formatBranchMoney(held, currency)} now`} />
          </div>
          <TextArea label="Reason" required rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Cash count on 14 Nov came up 50,000 short; receipt RC-221 was entered twice" />
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">Review</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <dl className="divide-y divide-ink-100 rounded-xl border border-ink-200 text-sm">
            <div className="flex justify-between px-4 py-2.5"><dt className="text-ink-500">Branch</dt><dd className="font-medium text-ink-900">{branch.name}</dd></div>
            <div className="flex justify-between px-4 py-2.5"><dt className="text-ink-500">Adjustment</dt>
              <dd className={`font-semibold tabular-nums ${direction === "up" ? "text-success-700" : "text-error-600"}`}>
                {direction === "up" ? "+" : "−"}{formatBranchMoney(value, currency)}
              </dd></div>
            <div className="flex justify-between px-4 py-2.5"><dt className="text-ink-500">Balance after approval</dt>
              <dd className="tabular-nums text-ink-900">{formatBranchMoney(held, currency)} → <span className="font-semibold">{formatBranchMoney(after, currency)}</span></dd></div>
            <div className="px-4 py-2.5"><dt className="text-ink-500">Reason</dt><dd className="mt-1 whitespace-pre-wrap text-ink-800">{reason.trim()}</dd></div>
          </dl>
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setStep("form")}>Back</Button>
            <Button type="button" loading={busy} onClick={() => void submit()}>Request adjustment</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
