"use client";
import { parseAmountFromDisplay } from "@/lib/amountFormatting";
import { AmountInput } from "@/components/finance/AmountInput";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { BranchPicker } from "@/components/BranchPicker";
import { money } from "./formatters";
import { errText } from "./formatters";
import type { Salary } from "./types";
import { usePaymentKey } from "@/lib/paymentKey";

const METHODS = [
  { value: "bank", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "mobile", label: "Mobile money" },
  { value: "cheque", label: "Cheque" },
];

export function PaySalaryModal({
  open, onClose, salary, onDone, bulkIds,
}: {
  open: boolean;
  onClose: () => void;
  salary: Salary | null;
  onDone: () => void;
  bulkIds?: string[];
}) {
  const [branch, setBranch] = useState<string | null>(null);
  const [method, setMethod] = useState("bank");
  const paymentKey = usePaymentKey(open && salary ? salary.id : null);
  const [charges, setCharges] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMethod(salary?.payment_method || "bank");
      setCharges("");
      setReference("");
      setNotes("");
      setError(null);
    }
  }, [open, salary?.id]);

  const isBulk = (bulkIds?.length || 0) > 1;
  const currency = salary?.currency || "TZS";

  async function submit() {
    if (!branch) { setError("Pick a paying branch."); return; }
    setSaving(true); setError(null);
    try {
      if (isBulk && bulkIds) {
        await api.post("/api/v1/salaries/bulk-pay/", {
          salary_ids: bulkIds, branch, payment_method: method,
          total_charges: parseAmountFromDisplay(charges) || "0", reference_number: reference, notes,
        });
      } else if (salary) {
        await api.post(`/api/v1/salaries/${salary.id}/pay/`, {
          branch, payment_method: method, transaction_charges: parseAmountFromDisplay(charges) || "0",
          reference_number: reference, notes, idempotency_key: paymentKey,
        });
      }
      onDone();
      onClose();
    } catch (e) {
      setError(errText(e, "Payment failed."));
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={isBulk ? `Pay ${bulkIds?.length} salaries` : "Pay salary"}>
      {salary && (
        <p className="mb-4 text-sm text-ink-500">
          {isBulk ? `${bulkIds?.length} selected` : `${salary.employee_name} · ${salary.month_display} ${salary.year}`}
          {" — "}{money(salary.total_amount, currency)}
        </p>
      )}
      <div className="space-y-3">
        <BranchPicker value={branch} onChange={setBranch} label="Paying branch" required />
        <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
          {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
        <AmountInput label="Transaction charges" currency={currency} value={charges} onValueChange={setCharges} />
        <Field label="Reference" placeholder="e.g. TXN-4821" value={reference} onChange={(e) => setReference(e.target.value)} />
        <TextArea label="Notes" placeholder="Add a note for this payment (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="button" loading={saving} onClick={submit}>{isBulk ? "Pay selected" : "Pay"}</Button>
      </div>
    </Modal>
  );
}
