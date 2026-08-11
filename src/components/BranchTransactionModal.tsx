"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { Button, Field, Select } from "@/components/primitives";
import { BranchPicker } from "@/components/BranchPicker";

const CURRENCIES = [
  { value: "TZS", label: "TZS — Tanzanian Shilling" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "ZMW", label: "ZMW — Zambian Kwacha" },
];

interface BranchTransactionModalProps {
  type: "deposit" | "transfer";
  sourceBranchId: string;
  onClose: () => void;
  onDone: () => void;
}

export function BranchTransactionModal({ type, sourceBranchId, onClose, onDone }: BranchTransactionModalProps) {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [description, setDescription] = useState("");
  const [destination, setDestination] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (Number(amount) <= 0) { setError("Amount must be greater than zero."); return; }
    if (type === "transfer" && !destination) { setError("Choose a destination branch."); return; }
    if (type === "transfer" && destination === sourceBranchId) { setError("Source and destination branch must be different."); return; }

    setBusy(true); setError(null);
    try {
      if (type === "deposit") {
        await api.post(`/api/v1/branches/${sourceBranchId}/deposits/`, { amount, currency, description });
      } else {
        await api.post(`/api/v1/branches/${sourceBranchId}/transfers/`, { amount, currency, description, destination_branch: destination });
      }
      onDone();
    } catch (e: any) {
      const d = e.response?.data;
      setError(typeof d === "object" ? (d.detail ?? Object.values(d).flat().join(" ")) : "Request failed");
    } finally { setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title={type === "deposit" ? "New deposit" : "New transfer"}>
      <form onSubmit={submit} className="space-y-4">
        {type === "transfer" && (
          <BranchPicker
            label="Destination branch" value={destination} onChange={setDestination}
            onlyAccessible={false} exclude={sourceBranchId} required
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <Field label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional note" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit request"}</Button>
        </div>
      </form>
    </Modal>
  );
}
