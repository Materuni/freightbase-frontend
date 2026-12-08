"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, TextArea } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { fuelMoney, fuelNum, litres } from "./format";
import type { FuelOrderRow } from "./types";

export type FuelAction = "approve" | "reject" | "issue" | "cancel";

const COPY: Record<FuelAction, { title: string; confirm: string; danger?: boolean }> = {
  approve: { title: "Approve fuel order", confirm: "Approve" },
  reject: { title: "Reject fuel order", confirm: "Reject", danger: true },
  issue: { title: "Issue fuel", confirm: "Issue fuel" },
  cancel: { title: "Cancel fuel order", confirm: "Cancel order", danger: true },
};

/** The approve / reject / issue / cancel windows of the fuel order page. */
export function FuelOrderActionModal({ order, action, onClose, onDone }: {
  order: FuelOrderRow;
  action: FuelAction | null;
  onClose: () => void;
  onDone: (updated: FuelOrderRow) => void;
}) {
  const [liters, setLiters] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFor, setOpenFor] = useState<FuelAction | null>(null);

  // Fresh fields each time a window opens.
  if (action !== openFor) {
    setOpenFor(action);
    setError(null);
    setNotes("");
    setLiters(action === "approve" ? String(fuelNum(order.liters_requested))
      : action === "issue" ? String(fuelNum(order.liters_approved ?? order.liters_requested)) : "");
  }
  if (!action) return null;

  const copy = COPY[action];
  const needsReason = action === "reject" || action === "cancel";
  const litersValue = fuelNum(liters);
  const cost = litersValue * fuelNum(order.unit_price);
  const cash = fuelNum(order.provider_cash_balance);
  const short = action === "issue" && order.payment_type === "deposit" && order.provider_cash_balance != null && cost > cash;

  async function submit() {
    if (needsReason && !notes.trim()) { setError(action === "reject" ? "Say why the order is rejected." : "Say why the order is cancelled."); return; }
    if ((action === "approve" || action === "issue") && !(litersValue > 0)) { setError("Enter the litres."); return; }
    setBusy(true); setError(null);
    const body =
      action === "approve" ? { liters_approved: String(litersValue), notes: notes.trim() }
      : action === "issue" ? { liters_issued: String(litersValue), notes: notes.trim() }
      : action === "reject" ? { notes: notes.trim() }
      : { reason: notes.trim() };
    try {
      const { data } = await api.post(`/api/v1/fuel-orders/${order.id}/${action}/`, body);
      onDone(data);
    } catch (e: any) {
      const d = e.response?.data;
      setError(d?.detail || (typeof d === "object" ? Object.values(d).flat().join(" ") : "") || "That didn't work. Try again.");
    } finally { setBusy(false); }
  }

  return (
    <Modal open onClose={() => !busy && onClose()} title={copy.title} subtitle={order.order_number} tone={copy.danger ? "danger" : "default"}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-ink-200 bg-ink-50/60 p-4 text-sm">
          <div><dt className="text-xs text-ink-500">Provider</dt><dd className="font-medium text-ink-900">{order.provider_name || "—"}</dd></div>
          <div><dt className="text-xs text-ink-500">Requested</dt><dd className="font-medium tabular-nums text-ink-900">{litres(order.liters_requested)}</dd></div>
          {order.liters_approved ? (
            <div><dt className="text-xs text-ink-500">Approved</dt><dd className="font-medium tabular-nums text-ink-900">{litres(order.liters_approved)}</dd></div>
          ) : null}
          <div><dt className="text-xs text-ink-500">Price per litre</dt><dd className="font-medium tabular-nums text-ink-900">{fuelNum(order.unit_price) > 0 ? fuelMoney(order.unit_price, order.currency) : "—"}</dd></div>
        </dl>

        {(action === "approve" || action === "issue") && (
          <Field
            label={action === "approve" ? "Litres approved" : "Litres issued"}
            type="number"
            min={0}
            step="0.01"
            value={liters}
            onChange={(e) => setLiters(e.target.value)}
            hint={fuelNum(order.unit_price) > 0 ? `Cost ${fuelMoney(cost, order.currency)}` : undefined}
            required
          />
        )}

        {action === "issue" && order.provider_cash_balance != null && (
          <p className={`rounded-lg px-3 py-2 text-sm ${short ? "bg-error-50 text-error-700" : "bg-ink-50 text-ink-700"}`}>
            {order.payment_type === "credit"
              ? <>On credit: {order.provider_name} is owed {fuelMoney(order.provider_amount_owed, order.currency)} now.</>
              : short
                ? <>{order.provider_name} has only {fuelMoney(cash, order.currency)} on deposit — not enough for {fuelMoney(cost, order.currency)}. Deposit more first.</>
                : <>{order.provider_name} has {fuelMoney(cash, order.currency)} on deposit; {fuelMoney(Math.max(0, cash - cost), order.currency)} is left after this order.</>}
          </p>
        )}

        <TextArea
          label={needsReason ? "Reason" : "Notes (optional)"}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={action === "reject" ? "e.g. Litres too high for this route" : action === "cancel" ? "e.g. Trip cancelled" : ""}
          required={needsReason}
        />

        <ModalQuestion tone={copy.danger ? "danger" : "default"}>
          {action === "approve" && `Approve ${litres(litersValue)} for ${order.order_number}?`}
          {action === "reject" && `Reject ${order.order_number}? This cannot be undone.`}
          {action === "issue" && `Issue ${litres(litersValue)} and charge ${fuelMoney(cost, order.currency)} to ${order.provider_name}?`}
          {action === "cancel" && `Cancel ${order.order_number}? This cannot be undone.`}
        </ModalQuestion>
        {error && <p className="text-sm text-error-600">{error}</p>}
      </div>
      <ModalActions>
        <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Back</Button>
        <Button type="button" variant={copy.danger ? "danger" : "primary"} loading={busy} disabled={short} onClick={() => void submit()}>
          {copy.confirm}
        </Button>
      </ModalActions>
    </Modal>
  );
}
