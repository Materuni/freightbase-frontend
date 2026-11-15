"use client";
import { TripInvoicesCard } from "./TripInvoicesCard";
import { parseNumericValue } from "@/lib/tripFxDisplay";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import {
  formatAmountForDisplay,
  parseAmountFromDisplay,
  getAmountPlaceholder,
  validateFormattedAmount,
  formatAmountForAPI,
} from "@/lib/amountFormatting";
import { Button, Badge, Field, Select, TextArea, RowActionButton } from "@/components/primitives";
import { DateRangeSelector } from "@/components/form/DateRangeSelector";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { DetailActions } from "@/components/DetailActions";
import { IconCash, IconInvoice } from "@/components/icons";
import { TripExpensesTable } from "./TripExpensesTable";
import { TripCurrencyPanel, useTripFxState } from "./TripCurrencyPanel";
import {
  TripAssignmentProfitabilitySection,
  TripCashFlowSummary,
  TripCategoryBreakdownSection,
  TripFuelOrdersFinanceSection,
  TripPaymentManagementSection,
  TripProfitSnapshot,
  type TripInvoiceRow,
} from "./TripFinanceDashboard";
import {
  TripDataTable,
  TripDetailSection,
  TripTableCell,
  TripTableRow,
} from "./TripDetailSection";
import {
  aggregateCashRequestsByCurrency,
  aggregateCategoryBreakdown,
  type CashRequestRow,
} from "./useTripFinanceAggregates";
import { useTripDetail } from "./TripDetailContext";
import type { Trip, TripPayment, TripAdditionalCharge, TransportationExpense, TruckAssignment, TripFinancialSummary, FuelOrder } from "./types";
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

const PAYMENT_COLUMNS = [
  { key: "type", label: "Type" },
  { key: "amount", label: "Amount", align: "right" as const },
  { key: "date", label: "Date" },
  { key: "method", label: "Method" },
  { key: "reference", label: "Reference" },
  { key: "status", label: "Status" },
];

const CHARGE_COLUMNS = [
  { key: "type", label: "Type" },
  { key: "description", label: "Description" },
  { key: "period", label: "Period" },
  { key: "amount", label: "Amount", align: "right" as const },
  { key: "status", label: "Status" },
];

export function TripFinanceTab({
  trip,
  assignments,
  summary,
  summaryLoading,
  onFinanceChanged,
}: {
  trip: Trip;
  assignments: TruckAssignment[];
  summary: TripFinancialSummary | null;
  summaryLoading?: boolean;
  onFinanceChanged?: () => void;
}) {
  const router = useRouter();
  const { setTrip, reloadTrip } = useTripDetail();
  const canManage = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);

  const fx = useTripFxState(trip);
  const fxProps = {
    viewCurrency: fx.viewCurrency,
    tripCurrency: fx.tripCurrency,
    effectiveFxRates: fx.effectiveFxRates,
  };

  const [payments, setPayments] = useState<TripPayment[]>([]);
  const [charges, setCharges] = useState<TripAdditionalCharge[]>([]);
  const [expenses, setExpenses] = useState<TransportationExpense[]>([]);
  const [cashRequests, setCashRequests] = useState<CashRequestRow[]>([]);
  const [fuelOrders, setFuelOrders] = useState<FuelOrder[]>([]);
  const [invoices, setInvoices] = useState<TripInvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<TripPayment | null>(null);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [cancelCharge, setCancelCharge] = useState<TripAdditionalCharge | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelPayment, setCancelPayment] = useState<TripPayment | null>(null);
  const [cancelSaving, setCancelSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get(`/api/v1/trip-payments/?trip=${trip.id}`).then((r) => setPayments(apiList(r.data))).catch(() => setPayments([])),
      api.get(`/api/v1/trip-additional-charges/?trip=${trip.id}`).then((r) => setCharges(apiList(r.data))).catch(() => setCharges([])),
      api.get(`/api/v1/transportation-expenses/?trip=${trip.id}`).then((r) => setExpenses(apiList(r.data))).catch(() => setExpenses([])),
      api.get(`/api/v1/cash-requests/?trip=${trip.id}`).then((r) => setCashRequests(apiList(r.data))).catch(() => setCashRequests([])),
      api.get(`/api/v1/fuel-orders/?trip=${trip.id}`).then((r) => setFuelOrders(apiList(r.data))).catch(() => setFuelOrders([])),
      api.get(`/api/v1/invoices/?trip=${trip.id}`).then((r) => setInvoices(apiList(r.data))).catch(() => setInvoices([])),
    ]).finally(() => setLoading(false));
  };

  const refresh = () => {
    load();
    onFinanceChanged?.();
  };

  useEffect(() => { load(); }, [trip.id]);

  const cashByCurrency = useMemo(() => aggregateCashRequestsByCurrency(cashRequests), [cashRequests]);
  const categoryRows = useMemo(() => aggregateCategoryBreakdown(expenses), [expenses]);

  async function confirmPayment(id: string) {
    await api.post(`/api/v1/trip-payments/${id}/confirm/`);
    refresh();
  }

  async function cancelPaymentSubmit() {
    if (!cancelPayment) return;
    setCancelSaving(true);
    try {
      await api.delete(`/api/v1/trip-payments/${cancelPayment.id}/`);
      setCancelPayment(null);
      refresh();
    } finally { setCancelSaving(false); }
  }

  async function cancelChargeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelCharge || !cancelReason.trim()) return;
    setCancelSaving(true);
    try {
      await api.post(`/api/v1/trip-additional-charges/${cancelCharge.id}/cancel/`, { reason: cancelReason.trim() });
      setCancelCharge(null);
      setCancelReason("");
      refresh();
    } finally { setCancelSaving(false); }
  }

  const paymentColumns = canManage
    ? [...PAYMENT_COLUMNS, { key: "actions", label: "" }]
    : PAYMENT_COLUMNS;

  const chargeColumns = canManage
    ? [...CHARGE_COLUMNS, { key: "actions", label: "" }]
    : CHARGE_COLUMNS;

  const paymentTable = (
    <TripDataTable
      columns={paymentColumns}
      minWidth="720px"
      loading={loading}
      empty={!loading && payments.length === 0 ? undefined : undefined}
    >
      {payments.map((p) => (
        <TripTableRow key={p.id}>
          <TripTableCell className="font-medium text-ink-800">{paymentTypeLabel(p.payment_type)}</TripTableCell>
          <TripTableCell align="right" className="font-medium text-ink-900">{money(p.amount, p.currency)}</TripTableCell>
          <TripTableCell>{formatDate(p.payment_date)}</TripTableCell>
          <TripTableCell className="capitalize">{p.payment_method || "—"}</TripTableCell>
          <TripTableCell>{p.reference_number || "—"}</TripTableCell>
          <TripTableCell><Badge value={p.payment_status} /></TripTableCell>
          {canManage && (
            <TripTableCell align="right">
              <div className="flex justify-end gap-2">
                {p.payment_status === "pending" && (
                  <RowActionButton onClick={() => setEditingPayment(p)}>Edit</RowActionButton>
                )}
                {p.payment_status !== "confirmed" && p.payment_status !== "cancelled" && (
                  <RowActionButton onClick={() => confirmPayment(p.id)}>Confirm</RowActionButton>
                )}
                {p.payment_status !== "confirmed" && p.payment_status !== "cancelled" && (
                  <RowActionButton tone="error" onClick={() => setCancelPayment(p)}>Cancel</RowActionButton>
                )}
              </div>
            </TripTableCell>
          )}
        </TripTableRow>
      ))}
    </TripDataTable>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-500">Finance dashboard for trip {trip.reference}</p>
        <DetailActions
          primary={[
            ...(canManage ? [{
              id: "record-payment",
              label: "Record payment",
              shortLabel: "Payment",
              onClick: () => setPaymentOpen(true),
            }] : []),
            {
              id: "raise-cash",
              label: "Raise cash request",
              shortLabel: "Cash",
              onClick: () => router.push(`/cash/create?type=transportation&trip=${trip.id}`),
            },
          ]}
          overflow={[
            ...(canManage ? [{
              id: "add-charge",
              label: "Add charge",
              onClick: () => setChargeOpen(true),
            }] : []),
            {
              id: "manage-fuel",
              label: "Manage fuel orders",
              onClick: () => router.push(`/trips/${trip.id}/fuel`),
            },
            {
              id: "refresh",
              label: "Refresh financial snapshot",
              onClick: refresh,
            },
          ]}
        />
      </div>

      <TripCurrencyPanel
        trip={trip}
        canManage={canManage}
        fxOverrides={fx.fxOverrides}
        setFxOverrides={fx.setFxOverrides}
        viewCurrency={fx.viewCurrency}
        setViewCurrency={fx.setViewCurrency}
        fxConfigs={fx.fxConfigs}
        tripCurrency={fx.tripCurrency}
        storedRatesSummary={fx.storedRatesSummary}
        onSaved={(updated) => { setTrip(updated); reloadTrip(); refresh(); }}
      />

      <TripProfitSnapshot summary={summary} loading={summaryLoading} {...fxProps} />

      <TripCashFlowSummary
        summary={summary}
        cashByCurrency={cashByCurrency}
        loading={summaryLoading || loading}
        {...fxProps}
      />

      <TripFuelOrdersFinanceSection
        fuelOrders={fuelOrders}
        loading={loading}
        tripId={trip.id}
        {...fxProps}
      />

      <TripCategoryBreakdownSection
        rows={categoryRows}
        loading={loading}
        {...fxProps}
      />

      <TripAssignmentProfitabilitySection
        summary={summary}
        assignments={assignments}
        tripId={trip.id}
        loading={summaryLoading}
        {...fxProps}
      />

      <TripPaymentManagementSection
        summary={summary}
        payments={payments}
        loading={summaryLoading || loading}
        paymentTable={payments.length > 0 ? paymentTable : null}
        {...fxProps}
      />

      {/* The same Invoice & payments card as the trip's Overview and clearance files. */}
      <TripInvoicesCard
        tripId={trip.id}
        refreshKey={trip.updated_at}
        agreed={{
          amount: summary ? parseNumericValue(summary.total_billable) || 0 : parseNumericValue(trip.total_quotation ?? trip.quotation_amount) || 0,
          currency: summary?.currency || trip.currency || "TZS",
        }}
        client={{ id: trip.client, name: trip.client_name }}
      />

      <TripDetailSection
        title="Additional charges"
        subtitle="Detention, demurrage, and other billable extras"
        icon={<IconInvoice className="h-5 w-5" />}
        action={
          canManage ? (
            <Button variant="ghost" onClick={() => setChargeOpen(true)}>+ Add charge</Button>
          ) : undefined
        }
        noPadding
      >
        <TripDataTable
          columns={chargeColumns}
          minWidth="720px"
          loading={loading}
          empty={!loading && charges.length === 0 ? "No additional charges yet." : undefined}
        >
          {charges.map((c) => (
            <TripTableRow key={c.id}>
              <TripTableCell className="font-medium text-ink-800">{chargeTypeLabel(c.charge_type)}</TripTableCell>
              <TripTableCell className="max-w-[240px]">
                <span className="text-ink-800">{c.description}</span>
                {c.notes && <span className="mt-0.5 block text-xs text-ink-500">{c.notes}</span>}
              </TripTableCell>
              <TripTableCell className="text-ink-600">
                {c.period_start_date ? `${formatDate(c.period_start_date)} – ${formatDate(c.period_end_date)}` : "—"}
              </TripTableCell>
              <TripTableCell align="right" className="font-medium text-ink-900">{money(c.amount, c.currency)}</TripTableCell>
              <TripTableCell><Badge value={c.status} /></TripTableCell>
              {canManage && (
                <TripTableCell align="right">
                  {c.status !== "deleted" && (
                    <RowActionButton tone="error" onClick={() => setCancelCharge(c)}>Cancel</RowActionButton>
                  )}
                </TripTableCell>
              )}
            </TripTableRow>
          ))}
        </TripDataTable>
      </TripDetailSection>

      <TripDetailSection
        title="Expenses"
        subtitle="Track cash requests and disbursements linked to this trip"
        icon={<IconCash className="h-5 w-5" />}
        action={(
          <Link href={`/cash/create?type=transportation&trip=${trip.id}`}>
            <Button>Raise cash request</Button>
          </Link>
        )}
        noPadding
      >
        <TripExpensesTable expenses={expenses} assignments={assignments} loading={loading} />
      </TripDetailSection>

      <PaymentModal
        open={paymentOpen || !!editingPayment}
        trip={trip}
        payment={editingPayment}
        onClose={() => { setPaymentOpen(false); setEditingPayment(null); }}
        onDone={() => { setPaymentOpen(false); setEditingPayment(null); refresh(); }}
      />

      <ChargeModal
        open={chargeOpen}
        trip={trip}
        assignments={assignments}
        onClose={() => setChargeOpen(false)}
        onDone={() => { setChargeOpen(false); refresh(); }}
      />

      <Modal open={!!cancelCharge} onClose={() => setCancelCharge(null)} title="Cancel charge" tone="danger"
        subtitle={cancelCharge ? `${chargeTypeLabel(cancelCharge.charge_type)} · ${money(cancelCharge.amount, cancelCharge.currency)}` : undefined}>
        <form onSubmit={cancelChargeSubmit} className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            {cancelCharge?.description || "This charge"} will be marked cancelled and will no longer bill on this trip.
          </p>
          <TextArea label="Cancellation reason *" placeholder="Why is this payment being cancelled?" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3} required />
          <ModalQuestion tone="danger">Cancel this charge? It will no longer appear as billable.</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setCancelCharge(null)}>Back</Button>
            <Button type="submit" variant="danger" loading={cancelSaving} loadingLabel="Cancelling…">Cancel charge</Button>
          </ModalActions>
        </form>
      </Modal>

      <Modal open={!!cancelPayment} onClose={() => setCancelPayment(null)} title="Cancel payment" tone="danger"
        subtitle={cancelPayment ? `${paymentTypeLabel(cancelPayment.payment_type)} · ${money(cancelPayment.amount, cancelPayment.currency)}` : undefined}>
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            This payment will be removed and will no longer count toward collections on this trip.
          </p>
          <ModalQuestion tone="danger">Cancel this payment?</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setCancelPayment(null)}>Back</Button>
            <Button type="button" variant="danger" loading={cancelSaving} loadingLabel="Cancelling…" onClick={cancelPaymentSubmit}>Cancel payment</Button>
          </ModalActions>
        </div>
      </Modal>
    </div>
  );
}

function PaymentModal({ open, trip, payment, onClose, onDone }: {
  open: boolean; trip: Trip; payment?: TripPayment | null; onClose: () => void; onDone: () => void;
}) {
  const isEdit = !!payment;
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
    setPaymentType(payment?.payment_type ?? "advance");
    setCurrency(payment?.currency ?? trip.currency);
    setDisplayAmount(payment ? formatAmountForDisplay(parseAmountFromDisplay(String(payment.amount)), payment.currency) : "");
    setPaymentDate(payment?.payment_date ?? new Date().toISOString().slice(0, 10));
    setPaymentMethod(payment?.payment_method ?? "");
    setReferenceNumber(payment?.reference_number ?? "");
    setNotes(payment?.notes ?? "");
    setError(null);
  }, [open, trip.currency, payment]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = validateFormattedAmount(displayAmount, currency);
    if (!v.isValid) { setError(v.error ?? "Invalid amount."); return; }
    setSaving(true);
    setError(null);
    const payload = {
      trip: trip.id,
      payment_type: paymentType,
      amount: formatAmountForAPI(displayAmount),
      currency,
      payment_date: paymentDate,
      payment_method: paymentMethod,
      reference_number: referenceNumber,
      notes,
    };
    try {
      if (isEdit && payment) {
        await api.patch(`/api/v1/trip-payments/${payment.id}/`, payload);
      } else {
        await api.post("/api/v1/trip-payments/", payload);
      }
      onDone();
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? (isEdit ? "Couldn't update payment." : "Couldn't record payment."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit client payment" : "Record client payment"}
      subtitle={`${isEdit ? "Update" : "Record"} money received against trip ${trip.reference}.`}>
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
        <Field label="Reference number" placeholder="e.g. TXN-4821" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
        <TextArea label="Notes" placeholder="Add a note for this payment (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Save payment"}</Button>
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
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? "Couldn't add charge.");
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
        <Field label="Description *" placeholder="What is this charge for?" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount *" value={displayAmount} onChange={(e) => setDisplayAmount(formatAmountForDisplay(parseAmountFromDisplay(e.target.value), currency))} placeholder={getAmountPlaceholder(currency)} />
          <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <DateRangeSelector
          label="Period"
          start={periodStart}
          end={periodEnd}
          onChange={({ start, end }) => {
            setPeriodStart(start);
            setPeriodEnd(end);
          }}
        />
        <Select label="Truck assignment (optional)" value={truckAssignment} onChange={(e) => setTruckAssignment(e.target.value)}>
          <option value="">All trucks / not specific</option>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>{a.vehicle_name} · {a.driver_name}</option>
          ))}
        </Select>
        <TextArea label="Notes" placeholder="Add a note for this charge (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Add charge</Button>
        </div>
      </form>
    </Modal>
  );
}
