"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import {
  formatAmountForDisplay,
  parseAmountFromDisplay,
  getAmountPlaceholder,
  validateFormattedAmount,
  formatAmountForAPI,
} from "@/lib/amountFormatting";
import { Button, Card, Badge, Field, Select, TextArea, RowActionButton } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import type { Trip, TripPayment, TripAdditionalCharge, TransportationExpense, TruckAssignment } from "./types";
import { chargeTypeLabel, formatDate, paymentTypeLabel } from "./formatters";
import { money } from "./money";

const PAYMENT_TYPES = [
  { value: "advance", label: "Advance payment" },
  { value: "partial", label: "Partial payment" },
  { value: "final", label: "Final payment" },
  { value: "adjustment", label: "Adjustment" },
];

const CHARGE_TYPES = [
  { value: "detention", label: "Detention" },
  { value: "demurrage", label: "Demurrage" },
  { value: "border_delay", label: "Border delay" },
  { value: "storage", label: "Storage" },
  { value: "other", label: "Other" },
];

const CURRENCIES = [
  { value: "TZS", label: "TZS" },
  { value: "USD", label: "USD" },
  { value: "ZMW", label: "ZMW" },
];

function SectionCard({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </Card>
  );
}

export function TripFinanceTab({ trip, assignments }: { trip: Trip; assignments: TruckAssignment[] }) {
  const canManage = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);

  const [payments, setPayments] = useState<TripPayment[]>([]);
  const [charges, setCharges] = useState<TripAdditionalCharge[]>([]);
  const [expenses, setExpenses] = useState<TransportationExpense[]>([]);
  const [loading, setLoading] = useState(true);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [cancelCharge, setCancelCharge] = useState<TripAdditionalCharge | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get(`/api/v1/trip-payments/?trip=${trip.id}`).then((r) => setPayments(r.data.results ?? r.data)).catch(() => setPayments([])),
      api.get(`/api/v1/trip-additional-charges/?trip=${trip.id}`).then((r) => setCharges(r.data.results ?? r.data)).catch(() => setCharges([])),
      api.get(`/api/v1/transportation-expenses/?trip=${trip.id}`).then((r) => setExpenses(r.data.results ?? r.data)).catch(() => setExpenses([])),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [trip.id]);

  const totalPayments = payments.filter((p) => p.payment_status !== "cancelled").reduce((s, p) => s + Number(p.amount), 0);
  const totalCharges = charges.filter((c) => c.status !== "deleted").reduce((s, c) => s + Number(c.amount), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount_approved || e.amount_requested), 0);

  async function confirmPayment(id: string) {
    await api.post(`/api/v1/trip-payments/${id}/confirm/`);
    load();
  }

  async function cancelChargeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelCharge || !cancelReason.trim()) return;
    await api.post(`/api/v1/trip-additional-charges/${cancelCharge.id}/cancel/`, { reason: cancelReason.trim() });
    setCancelCharge(null);
    setCancelReason("");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Client payments</div>
          <div className="mt-1 text-xl font-bold text-ink-900">{money(totalPayments, trip.currency)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Additional charges</div>
          <div className="mt-1 text-xl font-bold text-ink-900">{money(totalCharges, trip.currency)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Expenses</div>
          <div className="mt-1 text-xl font-bold text-ink-900">{money(totalExpenses, trip.currency)}</div>
        </Card>
      </div>

      <SectionCard
        title="Client payments"
        subtitle="Advance, partial, final, and adjustment payments from the client."
        action={canManage && <Button variant="ghost" onClick={() => setPaymentOpen(true)}>+ Record payment</Button>}
      >
        {loading ? <p className="text-sm text-ink-400">Loading…</p> : payments.length === 0 ? (
          <p className="text-sm text-ink-400">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-200 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                  <th className="pb-2 pr-4">Type</th>
                  <th className="pb-2 pr-4">Amount</th>
                  <th className="pb-2 pr-4">Date</th>
                  <th className="pb-2 pr-4">Method</th>
                  <th className="pb-2 pr-4">Reference</th>
                  <th className="pb-2 pr-4">Status</th>
                  {canManage && <th className="pb-2" />}
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-ink-100 last:border-0">
                    <td className="py-3 pr-4 font-medium">{paymentTypeLabel(p.payment_type)}</td>
                    <td className="py-3 pr-4">{money(p.amount, p.currency)}</td>
                    <td className="py-3 pr-4">{formatDate(p.payment_date)}</td>
                    <td className="py-3 pr-4 capitalize">{p.payment_method || "—"}</td>
                    <td className="py-3 pr-4">{p.reference_number || "—"}</td>
                    <td className="py-3 pr-4"><Badge value={p.payment_status} /></td>
                    {canManage && (
                      <td className="py-3 text-right">
                        {p.payment_status !== "confirmed" && p.payment_status !== "cancelled" && (
                          <RowActionButton onClick={() => confirmPayment(p.id)}>Confirm</RowActionButton>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Additional charges"
        subtitle="Detention, demurrage, border delay, storage, and other billable charges."
        action={canManage && <Button variant="ghost" onClick={() => setChargeOpen(true)}>+ Add charge</Button>}
      >
        {loading ? <p className="text-sm text-ink-400">Loading…</p> : charges.length === 0 ? (
          <p className="text-sm text-ink-400">No additional charges yet.</p>
        ) : (
          <div className="space-y-3">
            {charges.map((c) => (
              <div key={c.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-ink-100 px-4 py-3">
                <div>
                  <div className="font-medium text-ink-900">{chargeTypeLabel(c.charge_type)} — {c.description}</div>
                  <div className="mt-0.5 text-xs text-ink-500">
                    {c.period_start_date && `${formatDate(c.period_start_date)} – ${formatDate(c.period_end_date)}`}
                    {c.notes && ` · ${c.notes}`}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{money(c.amount, c.currency)}</span>
                  <Badge value={c.status} />
                  {canManage && c.status !== "deleted" && (
                    <RowActionButton tone="error" onClick={() => setCancelCharge(c)}>Cancel</RowActionButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Transportation expenses" subtitle="Cash requests and operational costs linked to this trip.">
        {loading ? <p className="text-sm text-ink-400">Loading…</p> : expenses.length === 0 ? (
          <p className="text-sm text-ink-400">No expenses linked yet.</p>
        ) : (
          <div className="space-y-2">
            {expenses.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-4 py-3 text-sm">
                <span className="font-medium text-ink-800">{e.description || "Expense"}</span>
                <span className="text-ink-600">{formatDate(e.incurred_at)}</span>
                <span className="font-semibold">{money(e.amount_approved || e.amount_requested, e.currency)}</span>
                <Badge value={e.operational_status} />
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <PaymentModal
        open={paymentOpen}
        trip={trip}
        onClose={() => setPaymentOpen(false)}
        onDone={() => { setPaymentOpen(false); load(); }}
      />

      <ChargeModal
        open={chargeOpen}
        trip={trip}
        assignments={assignments}
        onClose={() => setChargeOpen(false)}
        onDone={() => { setChargeOpen(false); load(); }}
      />

      <Modal open={!!cancelCharge} onClose={() => setCancelCharge(null)} title="Cancel charge" tone="danger"
        subtitle={cancelCharge ? `${chargeTypeLabel(cancelCharge.charge_type)} · ${money(cancelCharge.amount, cancelCharge.currency)}` : undefined}>
        <form onSubmit={cancelChargeSubmit} className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            {cancelCharge?.description || "This charge"} will be marked cancelled and will no longer bill on this trip.
          </p>
          <TextArea label="Cancellation reason *" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3} required />
          <ModalQuestion tone="danger">Cancel this charge? It will no longer appear as billable.</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setCancelCharge(null)}>Back</Button>
            <Button type="submit" variant="danger">Cancel charge</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}

function PaymentModal({ open, trip, onClose, onDone }: {
  open: boolean; trip: Trip; onClose: () => void; onDone: () => void;
}) {
  const [paymentType, setPaymentType] = useState("advance");
  const [currency, setCurrency] = useState(trip.currency);
  const [displayAmount, setDisplayAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPaymentType("advance");
    setCurrency(trip.currency);
    setDisplayAmount("");
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod("");
    setReferenceNumber("");
    setNotes("");
    setError(null);
  }, [open, trip.currency]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = validateFormattedAmount(displayAmount, currency);
    if (!v.isValid) { setError(v.error ?? "Invalid amount."); return; }
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/v1/trip-payments/", {
        trip: trip.id,
        payment_type: paymentType,
        amount: formatAmountForAPI(displayAmount),
        currency,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        reference_number: referenceNumber,
        notes,
      });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't record payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Record client payment"
      subtitle={`Record money received against trip ${trip.reference}.`}>
      <form onSubmit={submit} className="space-y-4">
        <Select label="Payment type *" value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
          {PAYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount *" value={displayAmount} onChange={(e) => setDisplayAmount(formatAmountForDisplay(parseAmountFromDisplay(e.target.value), currency))} placeholder={getAmountPlaceholder(currency)} />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <Field label="Payment date *" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
        <Field label="Payment method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Cash, bank transfer…" />
        <Field label="Reference number" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
        <TextArea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save payment</Button>
        </div>
      </form>
    </Modal>
  );
}

function ChargeModal({ open, trip, assignments, onClose, onDone }: {
  open: boolean; trip: Trip; assignments: TruckAssignment[]; onClose: () => void; onDone: () => void;
}) {
  const [chargeType, setChargeType] = useState("detention");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [displayAmount, setDisplayAmount] = useState("");
  const [currency, setCurrency] = useState(trip.currency);
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [truckAssignment, setTruckAssignment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setChargeType("detention");
    setDescription("");
    setNotes("");
    setDisplayAmount("");
    setCurrency(trip.currency);
    setPeriodStart("");
    setPeriodEnd("");
    setTruckAssignment("");
    setError(null);
  }, [open, trip.currency]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = validateFormattedAmount(displayAmount, currency);
    if (!v.isValid) { setError(v.error ?? "Invalid amount."); return; }
    if (!description.trim()) { setError("Description is required."); return; }
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/v1/trip-additional-charges/", {
        trip: trip.id,
        charge_type: chargeType,
        description: description.trim(),
        notes,
        amount: formatAmountForAPI(displayAmount),
        currency,
        period_start_date: periodStart || null,
        period_end_date: periodEnd || null,
        truck_assignment: truckAssignment || null,
      });
      onDone();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't add charge.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add additional charge" size="lg"
      subtitle={`Detention, demurrage, or other billable extras on ${trip.reference}.`}>
      <form onSubmit={submit} className="space-y-4">
        <Select label="Charge type *" value={chargeType} onChange={(e) => setChargeType(e.target.value)}>
          {CHARGE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Select>
        <Field label="Description *" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount *" value={displayAmount} onChange={(e) => setDisplayAmount(formatAmountForDisplay(parseAmountFromDisplay(e.target.value), currency))} placeholder={getAmountPlaceholder(currency)} />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Period start" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
          <Field label="Period end" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
        </div>
        <Select label="Truck assignment (optional)" value={truckAssignment} onChange={(e) => setTruckAssignment(e.target.value)}>
          <option value="">All trucks / not specific</option>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>{a.vehicle_name} · {a.driver_name}</option>
          ))}
        </Select>
        <TextArea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Add charge</Button>
        </div>
      </form>
    </Modal>
  );
}
