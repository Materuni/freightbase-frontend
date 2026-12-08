"use client";
import { FuelStatusPill } from "@/components/fuel/format";
import { invoiceHref } from "@/components/billing/types";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CurrencyCode } from "@/lib/fxRates";
import {
  convertAmountToView,
  formatCurrencyDisplay,
  formatDualAmount,
  parseNumericValue,
} from "@/lib/tripFxDisplay";
import type { CategoryBreakdownRow, CurrencyTotals } from "./useTripFinanceAggregates";
import { Badge, Button, RowActionButton } from "@/components/primitives";
import { IconCash, IconFuel, IconInvoice, IconRevenue, IconTrend } from "@/components/icons";
import {
  TripDataTable,
  TripDetailSection,
  TripMetricGrid,
  TripMetricTile,
  TripTableCell,
  TripTableRow,
} from "./TripDetailSection";
import type { FuelOrder, TripFinancialSummary, TripPayment, TruckAssignment } from "./types";
import { formatDate } from "./formatters";

type FxProps = {
  viewCurrency: CurrencyCode;
  tripCurrency: CurrencyCode;
  effectiveFxRates: Record<CurrencyCode, number>;
};

function DualMetric({
  label,
  amount,
  sourceCurrency,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
  loading,
  hint,
  tone,
}: {
  label: string;
  amount: number | string;
  sourceCurrency: string;
  loading?: boolean;
  hint?: string;
  tone?: "brand" | "success" | "warning" | "error" | "neutral";
} & FxProps) {
  const native = parseNumericValue(amount);
  const converted = convertAmountToView(
    native,
    sourceCurrency as CurrencyCode,
    viewCurrency,
    tripCurrency,
    effectiveFxRates,
  );
  const display = Number.isFinite(converted)
    ? formatCurrencyDisplay(converted, viewCurrency)
    : "—";
  const resolvedHint =
    hint ??
    (viewCurrency !== sourceCurrency && Number.isFinite(converted)
      ? `Orig: ${formatCurrencyDisplay(native, sourceCurrency)}`
      : undefined);

  return <TripMetricTile label={label} value={display} hint={resolvedHint} tone={tone} loading={loading} />;
}

function DualCell({
  amount,
  sourceCurrency,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
  className,
}: {
  amount: number;
  sourceCurrency: string;
  className?: string;
} & FxProps) {
  const converted = convertAmountToView(
    amount,
    sourceCurrency as CurrencyCode,
    viewCurrency,
    tripCurrency,
    effectiveFxRates,
  );
  const text = formatDualAmount(amount, sourceCurrency, converted, viewCurrency);
  return <TripTableCell className={className}>{text}</TripTableCell>;
}

function OtherCurrencyBlock({
  title,
  totalsByCurrency,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  title: string;
  totalsByCurrency: Record<string, CurrencyTotals>;
} & FxProps) {
  const entries = Object.entries(totalsByCurrency).filter(([c]) => c !== tripCurrency);
  if (entries.length === 0) return null;

  return (
    <div className="mt-4 rounded-lg border border-brand-100 bg-brand-50 px-4 py-3 text-xs text-brand-800">
      <p className="mb-2 font-medium">{title}</p>
      <div className="space-y-2">
        {entries.map(([currency, totals]) => (
          <div key={currency}>
            <span className="font-semibold">{currency}</span>
            {" "}
            Requested: {formatDualAmount(
              totals.requested,
              currency,
              convertAmountToView(totals.requested, currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates),
              viewCurrency,
            )}
            {" · "}
            Approved: {formatDualAmount(
              totals.approved,
              currency,
              convertAmountToView(totals.approved, currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates),
              viewCurrency,
            )}
            {" · "}
            Paid: {formatDualAmount(
              totals.paid,
              currency,
              convertAmountToView(totals.paid, currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates),
              viewCurrency,
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function actualSpend(summary: TripFinancialSummary) {
  return Number(summary.expenses_paid) + Number(summary.fuel_cost);
}

export function TripProfitSnapshot({
  summary,
  loading,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  summary: TripFinancialSummary | null;
  loading?: boolean;
} & FxProps) {
  if (!loading && !summary) return null;

  const spend = summary ? actualSpend(summary) : 0;
  const quoted = summary ? parseNumericValue(summary.total_billable) : NaN;
  const variance = summary ? quoted - spend : NaN;
  // Gross margin = gross profit / billed, from the same figures shown here
  // (Thosmamis shows it under Gross profit as "12.5% margin").
  const margin = Number.isFinite(variance) && quoted > 0 ? (variance / quoted) * 100 : null;
  const view = (amount: number) => convertAmountToView(amount, tripCurrency, viewCurrency, tripCurrency, effectiveFxRates);
  const show = (amount: number) => {
    const converted = view(amount);
    return Number.isFinite(converted) ? formatCurrencyDisplay(converted, viewCurrency) : "—";
  };
  const cash = summary ? parseNumericValue(summary.expenses_paid) : 0;
  const fuel = summary ? parseNumericValue(summary.fuel_cost) : 0;

  return (
    <TripDetailSection
      title="Trip profit snapshot"
      subtitle="What the client is billed vs what the trip has spent"
      icon={<IconTrend className="h-5 w-5" />}
    >
      {summary?.multi_currency_note && (
        <div className="mb-4 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-xs text-warning-700">
          {summary.multi_currency_note}
        </div>
      )}
      <TripMetricGrid className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TripMetricTile
          label="Billed"
          value={summary ? show(quoted) : "—"}
          hint="Quotation and additional charges"
          loading={loading}
        />
        <TripMetricTile
          label="Spent so far"
          value={summary ? show(spend) : "—"}
          hint={summary ? `Cash ${show(cash)} · Fuel ${show(fuel)}` : "Paid cash requests and issued fuel"}
          loading={loading}
        />
        <TripMetricTile
          label="Gross profit"
          value={summary ? show(variance) : "—"}
          hint={margin === null ? "No billed amount yet" : `${margin.toFixed(1)}% margin`}
          tone={variance >= 0 ? "success" : "error"}
          loading={loading}
        />
      </TripMetricGrid>
    </TripDetailSection>
  );
}

export function TripCashFlowSummary({
  summary,
  cashByCurrency,
  loading,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  summary: TripFinancialSummary | null;
  cashByCurrency: Record<string, CurrencyTotals>;
  loading?: boolean;
} & FxProps) {
  const summaryCurrency = summary?.currency ?? tripCurrency;
  const cf = summary?.cash_flow;

  const requested = cf
    ? convertAmountToView(parseNumericValue(cf.requested), summaryCurrency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates)
    : NaN;
  const approved = cf
    ? convertAmountToView(parseNumericValue(cf.approved), summaryCurrency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates)
    : NaN;
  const paid = cf
    ? convertAmountToView(parseNumericValue(cf.paid), summaryCurrency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates)
    : NaN;
  const outstanding = cf
    ? convertAmountToView(parseNumericValue(cf.outstanding), summaryCurrency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates)
    : NaN;

  return (
    <TripDetailSection title="Cash flow summary" subtitle="Transportation cash requests on this trip" icon={<IconCash className="h-5 w-5" />}>
      <TripMetricGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TripMetricTile label="Requested (all cash requests)" value={Number.isFinite(requested) ? formatCurrencyDisplay(requested, viewCurrency) : "—"} hint="Awaiting finance approval or payment" loading={loading} />
        <TripMetricTile label="Approved (finance)" value={Number.isFinite(approved) ? formatCurrencyDisplay(approved, viewCurrency) : "—"} hint="Approved by finance" tone="brand" loading={loading} />
        <TripMetricTile label="Paid" value={Number.isFinite(paid) ? formatCurrencyDisplay(paid, viewCurrency) : "—"} hint="Cash released to operations" tone="success" loading={loading} />
        <TripMetricTile label="Outstanding (approved − paid)" value={Number.isFinite(outstanding) ? formatCurrencyDisplay(outstanding, viewCurrency) : "—"} hint="Approved but pending payout" tone={Number(outstanding) > 0 ? "warning" : "neutral"} loading={loading} />
      </TripMetricGrid>
      <OtherCurrencyBlock
        title="Expenses logged in other currencies"
        totalsByCurrency={cashByCurrency}
        viewCurrency={viewCurrency}
        tripCurrency={tripCurrency}
        effectiveFxRates={effectiveFxRates}
      />
    </TripDetailSection>
  );
}

const FUEL_ORDER_COLUMNS = [
  { key: "order", label: "Order" },
  { key: "status", label: "Status" },
  { key: "provider", label: "Provider" },
  { key: "truck", label: "Truck" },
  { key: "liters", label: "Liters" },
  { key: "value", label: "Value", align: "right" as const },
  { key: "created", label: "Created" },
];

export function TripFuelOrdersFinanceSection({
  fuelOrders,
  loading,
  tripId,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  fuelOrders: FuelOrder[];
  loading?: boolean;
  tripId: string;
} & FxProps) {
  const issued = fuelOrders.filter((o) => o.order_status === "issued").length;
  const pending = fuelOrders.filter((o) => !["issued", "rejected", "cancelled"].includes(o.order_status)).length;
  const totalLiters = fuelOrders.reduce((acc, o) => acc + Number(o.liters_issued || 0), 0);

  return (
    <TripDetailSection
      title="Fuel orders"
      subtitle="Issuances, approvals, and pending fuel orders tied to this trip"
      icon={<IconFuel className="h-5 w-5" />}
      action={<Link href={`/trips/${tripId}/fuel`}><RowActionButton>Manage fuel orders</RowActionButton></Link>}
      noPadding
    >
      <div className="border-b border-ink-100 px-6 py-3 text-sm text-ink-600">
        Total orders: {fuelOrders.length} · Total liters: {totalLiters.toLocaleString()} L · Paid: {issued} · Pending / approval: {pending}
      </div>
      <TripDataTable columns={FUEL_ORDER_COLUMNS} loading={loading} empty={!loading && fuelOrders.length === 0 ? "No fuel orders for this trip." : undefined}>
        {fuelOrders.map((o) => {
          const value = parseNumericValue(o.total_cost);
          const currency = o.currency || tripCurrency;
          const converted = convertAmountToView(value, currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates);
          return (
            <TripTableRow key={o.id}>
              <TripTableCell className="font-medium">
                <Link href={`/fuel/${o.id}`} className="text-brand-600 hover:text-brand-700">{o.order_number}</Link>
              </TripTableCell>
              <TripTableCell><FuelStatusPill status={o.order_status} /></TripTableCell>
              <TripTableCell>{o.provider_name || "—"}</TripTableCell>
              <TripTableCell>{o.vehicle_name || "—"}</TripTableCell>
              <TripTableCell>{o.liters_issued} L</TripTableCell>
              <TripTableCell align="right">
                {value > 0 ? formatDualAmount(value, currency, converted, viewCurrency) : "—"}
              </TripTableCell>
              <TripTableCell>{o.created_at ? formatDate(o.created_at) : "—"}</TripTableCell>
            </TripTableRow>
          );
        })}
      </TripDataTable>
    </TripDetailSection>
  );
}

const CATEGORY_COLUMNS = [
  { key: "category", label: "Category" },
  { key: "currency", label: "Currency" },
  { key: "requested", label: "Requested" },
  { key: "approved", label: "Approved" },
  { key: "paid", label: "Paid" },
];

export function TripCategoryBreakdownSection({
  rows,
  loading,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  rows: CategoryBreakdownRow[];
  loading?: boolean;
} & FxProps) {
  return (
    <TripDetailSection
      title="Expense breakdown by category"
      subtitle="Where the money is allocated across all transportation cash requests"
      icon={<IconCash className="h-5 w-5" />}
      noPadding
    >
      <TripDataTable columns={CATEGORY_COLUMNS} loading={loading} empty={!loading && rows.length === 0 ? "No expenses logged yet." : undefined}>
        {rows.map((row) => (
          <TripTableRow key={`${row.category}-${row.currency}`}>
            <TripTableCell className="max-w-[200px] truncate font-medium">{row.category}</TripTableCell>
            <TripTableCell>{row.currency}</TripTableCell>
            <DualCell amount={row.requested} sourceCurrency={row.currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} />
            <DualCell amount={row.approved} sourceCurrency={row.currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} />
            <DualCell amount={row.paid} sourceCurrency={row.currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} />
          </TripTableRow>
        ))}
      </TripDataTable>
    </TripDetailSection>
  );
}

const PROFITABILITY_COLUMNS = [
  { key: "truck", label: "Truck" },
  { key: "status", label: "Status" },
  { key: "quotation", label: "Quotation", align: "right" as const },
  { key: "spend", label: "Paid spend", align: "right" as const },
  { key: "profit", label: "Profit", align: "right" as const },
  { key: "margin", label: "Margin", align: "right" as const },
  { key: "actions", label: "" },
];

function profitToneClass(value: number) {
  if (value > 0) return "font-semibold text-success-700";
  if (value < 0) return "font-semibold text-error-700";
  return "font-semibold text-ink-800";
}

export function TripAssignmentProfitabilitySection({
  summary,
  assignments,
  tripId,
  loading,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  summary: TripFinancialSummary | null;
  assignments: TruckAssignment[];
  tripId: string;
  loading?: boolean;
} & FxProps) {
  if (!summary?.per_assignment.length) return null;

  const statusById = new Map(assignments.map((a) => [a.id, a.assignment_status]));

  return (
    <TripDetailSection
      title="Assignment profitability"
      subtitle="Compare quotation vs. spend for each truck assignment"
      icon={<IconTrend className="h-5 w-5" />}
      noPadding
    >
      <TripDataTable columns={PROFITABILITY_COLUMNS} minWidth="720px" loading={loading}>
        {summary.per_assignment.map((row) => {
          const status = statusById.get(row.assignment_id) ?? "—";
          const quotation = parseNumericValue(row.quotation_amount);
          const spend = parseNumericValue(row.expenses_paid);
          const profit = parseNumericValue(row.estimated_profit);
          const quotationConv = convertAmountToView(quotation, tripCurrency, viewCurrency, tripCurrency, effectiveFxRates);
          const spendConv = convertAmountToView(spend, summary.currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates);
          const profitConv = convertAmountToView(profit, summary.currency as CurrencyCode, viewCurrency, tripCurrency, effectiveFxRates);

          return (
            <TripTableRow key={row.assignment_id}>
              <TripTableCell className="font-medium text-ink-800">{row.truck_unit}</TripTableCell>
              <TripTableCell><Badge value={status} /></TripTableCell>
              <TripTableCell align="right">{Number.isFinite(quotationConv) ? formatCurrencyDisplay(quotationConv, viewCurrency) : "—"}</TripTableCell>
              <TripTableCell align="right">{Number.isFinite(spendConv) ? formatCurrencyDisplay(spendConv, viewCurrency) : "—"}</TripTableCell>
              <TripTableCell align="right" className={profitToneClass(profit)}>
                {Number.isFinite(profitConv) ? formatCurrencyDisplay(profitConv, viewCurrency) : "—"}
              </TripTableCell>
              <TripTableCell align="right" className={profitToneClass(profit)}>{row.margin_percent.toFixed(1)}%</TripTableCell>
              <TripTableCell align="right">
                <Link href={`/trips/${tripId}/assignments/${row.assignment_id}`}>
                  <RowActionButton>View</RowActionButton>
                </Link>
              </TripTableCell>
            </TripTableRow>
          );
        })}
      </TripDataTable>
    </TripDetailSection>
  );
}

export interface TripInvoiceRow {
  id: string;
  invoice_number: string;
  invoice_date: string;
  currency: string;
  total_amount: string;
  paid_amount: string;
  outstanding_amount: string;
  invoice_status: string;
}

const INVOICE_COLUMNS = [
  { key: "number", label: "Invoice #" },
  { key: "date", label: "Date" },
  { key: "amount", label: "Amount", align: "right" as const },
  { key: "paid", label: "Paid", align: "right" as const },
  { key: "outstanding", label: "Outstanding", align: "right" as const },
  { key: "status", label: "Status" },
  { key: "actions", label: "Action" },
];

export function TripPaymentManagementSection({
  summary,
  payments,
  loading,
  paymentTable,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
}: {
  summary: TripFinancialSummary | null;
  payments: TripPayment[];
  loading?: boolean;
  paymentTable: ReactNode | null;
} & FxProps) {
  const pct = summary ? Math.min(100, Math.max(0, summary.payment_progress_percent)) : 0;
  const outstanding = summary ? parseNumericValue(summary.outstanding) : 0;

  return (
    <TripDetailSection
      title="Payment management"
      subtitle="Track and manage client payments for this trip"
      icon={<IconRevenue className="h-5 w-5" />}
      noPadding
    >
      <div className="border-b border-ink-100 px-6 py-4">
        <TripMetricGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DualMetric amount={summary?.total_billable ?? 0} sourceCurrency={tripCurrency} label="Total quotation" viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} loading={loading} />
          <DualMetric amount={summary?.payments_received ?? 0} sourceCurrency={tripCurrency} label="Total received" viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} loading={loading} tone="success" />
          <DualMetric amount={summary?.outstanding ?? 0} sourceCurrency={tripCurrency} label="Outstanding" viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} loading={loading} tone={outstanding > 0 ? "warning" : "neutral"} />
          <TripMetricTile label="Payment progress" value={summary ? `${pct.toFixed(1)}%` : "—"} loading={loading} />
        </TripMetricGrid>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink-100">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        {!loading && payments.length === 0 && (
          <p className="mt-3 text-sm text-ink-500">
            No payments recorded yet. Click &quot;Record payment&quot; to add the first payment.
          </p>
        )}
      </div>
      {paymentTable}
    </TripDetailSection>
  );
}

export function TripInvoiceManagementSection({
  invoices,
  loading,
  viewCurrency,
  tripCurrency,
  effectiveFxRates,
  onMakeDraft,
  makingDraft,
}: {
  invoices: TripInvoiceRow[];
  loading?: boolean;
  /** Finance / owner / HOD: draft an invoice for what the trip has not yet invoiced. */
  onMakeDraft?: () => void;
  makingDraft?: boolean;
} & FxProps) {
  const hasDraft = invoices.some((inv) => inv.invoice_status === "draft");
  return (
    <TripDetailSection
      title="Invoices & payments"
      subtitle="Made automatically from the trip's quotation and charges. Send the draft, or record a payment — that sends it too."
      icon={<IconInvoice className="h-5 w-5" />}
      action={onMakeDraft && !hasDraft ? (
        <Button variant="secondary" loading={makingDraft} onClick={onMakeDraft}>Invoice the balance</Button>
      ) : undefined}
      noPadding
    >
      <TripDataTable columns={INVOICE_COLUMNS} loading={loading} empty={!loading && invoices.length === 0 ? "No invoices for this trip yet." : undefined}>
        {invoices.map((inv) => {
          const currency = inv.currency || tripCurrency;
          const total = parseNumericValue(inv.total_amount);
          const paid = parseNumericValue(inv.paid_amount);
          const out = parseNumericValue(inv.outstanding_amount);
          return (
            <TripTableRow key={inv.id}>
              <TripTableCell className="font-medium">{inv.invoice_number}</TripTableCell>
              <TripTableCell>{formatDate(inv.invoice_date)}</TripTableCell>
              <DualCell amount={total} sourceCurrency={currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} className="font-medium" />
              <DualCell amount={paid} sourceCurrency={currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} />
              <DualCell amount={out} sourceCurrency={currency} viewCurrency={viewCurrency} tripCurrency={tripCurrency} effectiveFxRates={effectiveFxRates} />
              <TripTableCell><Badge value={inv.invoice_status} /></TripTableCell>
              <TripTableCell align="right">
                <Link href={invoiceHref(inv.id, "transport")}><RowActionButton>View</RowActionButton></Link>
              </TripTableCell>
            </TripTableRow>
          );
        })}
      </TripDataTable>
    </TripDetailSection>
  );
}
