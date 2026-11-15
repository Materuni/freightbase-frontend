"use client";
import { FuelStatusPill } from "@/components/fuel/format";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { Badge, Button } from "@/components/primitives";
import { IconCash, IconFuel } from "@/components/icons";
import { formatCurrencyDisplay } from "@/lib/tripFxDisplay";
import { moneyNum as num, totalsByCurrency } from "@/components/clearance/clearanceMoney";
import { TripDetailSection } from "./TripDetailSection";
import type { FuelOrder, TransportationExpense } from "./types";
import { expenseCategoryLabel, formatDate } from "./formatters";
import { formatCashCategoryLabel } from "@/lib/textFormatting";

/* Expenses & financials, as on the clearance file page: the trip's cash
   requests with what has been paid out, then its fuel orders with litres
   and the value issued. Totals stay per currency -- never added across. */

/** Paid in full, or the part paid so far -- the same rule as "Spent so far". */
function expensePaid(e: TransportationExpense) {
  if (e.payment_status === "paid") {
    const paid = num(e.amount_paid);
    return paid > 0 ? paid : num(e.amount_approved) || num(e.amount_requested);
  }
  if (e.payment_status === "partially_paid") return num(e.amount_paid);
  return 0;
}

function TotalsBar({ label, totals, extra }: { label: string; totals: [string, number][]; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-200 bg-ink-50/70 px-6 py-4">
      <div className="text-sm">{extra}</div>
      <p className="text-right text-sm text-ink-600">
        <span className="font-semibold text-ink-500">{label}: </span>
        <span className="font-medium tabular-nums text-ink-900">
          {totals.length === 0 ? "—" : totals.map(([currency, total]) => formatCurrencyDisplay(total, currency)).join(" · ")}
        </span>
      </p>
    </div>
  );
}

const th = "px-5 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-5 py-4 text-sm text-ink-700";

export function TripExpensesOverview({ tripId, expenses, fuel, loading }: {
  tripId: string;
  expenses: TransportationExpense[];
  fuel: FuelOrder[];
  loading: boolean;
}) {
  const paidCash = useMemo(() => totalsByCurrency(expenses, (e) => [e.currency || "TZS", expensePaid(e)]), [expenses]);
  const issuedFuel = useMemo(() => totalsByCurrency(fuel, (fo) =>
    fo.order_status === "issued" ? [fo.currency || "TZS", num(fo.total_cost)] : null), [fuel]);
  const fuelStats = useMemo(() => ({
    orders: fuel.length,
    liters: fuel.reduce((s, fo) => s + num(fo.order_status === "issued" ? fo.liters_issued : (fo.liters_requested ?? fo.liters_issued)), 0),
    issued: fuel.filter((fo) => fo.order_status === "issued").length,
    pending: fuel.filter((fo) => !["issued", "rejected", "cancelled"].includes(fo.order_status)).length,
  }), [fuel]);

  return (
    <TripDetailSection
      title="Expenses & financials"
      subtitle="Cash requests, disbursements and fuel linked to this trip."
      icon={<IconCash />}
      tone="bg-accent-50 text-accent-600"
      action={
        <Link href={`/cash/create?type=transportation&trip=${tripId}`}>
          <Button>Raise cash request</Button>
        </Link>
      }
      noPadding
    >
      {/* ── Cash requests (same table as the clearance file) ── */}
      <div className="p-6 pb-0">
        {loading ? (
          <p className="pb-6 text-sm text-ink-400">Loading expenses…</p>
        ) : expenses.length === 0 ? (
          <div className="mb-6 rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
            No cash requests or expenses have been linked to this trip yet.
          </div>
        ) : null}
      </div>
      {!loading && expenses.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-ink-200">
              <thead className="bg-ink-50">
                <tr>
                  <th className={`${th} pl-6`}>Category</th>
                  <th className={th}>User created</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Current approval</th>
                  <th className={th}>Payment status</th>
                  <th className={`${th} pr-6`}>Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {expenses.map((e) => {
                  const category = formatCashCategoryLabel(e.request_category) || expenseCategoryLabel(e.category) || e.cash_request_number || "—";
                  return (
                    <tr key={e.id} className="hover:bg-ink-50/60">
                      <td className={`${td} pl-6`}>
                        {e.cash_request ? (
                          <Link href={`/cash/${e.cash_request}`} className="block max-w-[18ch] truncate font-semibold text-brand-600 hover:text-brand-700" title={category}>
                            {category}
                          </Link>
                        ) : (
                          <span className="block max-w-[18ch] truncate font-semibold text-ink-800" title={category}>{category}</span>
                        )}
                      </td>
                      <td className={td}>{e.requested_by_name || "—"}</td>
                      <td className={`${td} font-medium tabular-nums text-ink-900`}>
                        {formatCurrencyDisplay(num(e.amount_requested), e.currency || "TZS")}
                      </td>
                      <td className={td}><Badge value={e.operational_status || "pending"} /></td>
                      <td className={td}><Badge value={e.payment_status || "not_paid"} /></td>
                      <td className={`${td} whitespace-nowrap pr-6 text-ink-500`}>{formatDate(e.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TotalsBar label="Total paid amount" totals={paidCash} />
          <div className="h-6" />
        </>
      )}

      {/* ── Fuel orders (Thosmamis' layout) ────────────── */}
      <div className="border-t border-ink-200 pt-6">
        <div className="flex flex-col gap-3 px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning-50 text-warning-600 [&>svg]:h-5 [&>svg]:w-5"><IconFuel /></span>
            <div>
              <h3 className="text-base font-semibold text-ink-900">Fuel orders</h3>
              <p className="text-sm text-ink-500">Fuel orders linked to this trip across every truck.</p>
            </div>
          </div>
          <Link href={`/trips/${tripId}/fuel`}>
            <Button variant="secondary">Manage fuel orders</Button>
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-6 text-sm text-ink-600">
          <span>Total orders: <strong className="text-ink-900">{fuelStats.orders}</strong></span>
          <span>Total litres: <strong className="text-ink-900">{fuelStats.liters.toLocaleString(undefined, { maximumFractionDigits: 2 })} L</strong></span>
          <span>Paid: <strong className="text-success-700">{fuelStats.issued}</strong></span>
          <span>Pending / approval: <strong className="text-warning-700">{fuelStats.pending}</strong></span>
        </div>
        <div className="mt-4">
          {loading ? (
            <p className="px-6 pb-5 text-sm text-ink-400">Loading fuel orders…</p>
          ) : fuel.length === 0 ? (
            <div className="mx-6 mb-6 rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">
              No fuel orders have been linked to this trip yet.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-ink-200">
                  <thead className="bg-ink-50">
                    <tr>
                      <th className={`${th} pl-6`}>Order</th>
                      <th className={th}>Provider</th>
                      <th className={th}>Requested by</th>
                      <th className={th}>Litres</th>
                      <th className={th}>Value</th>
                      <th className={th}>Status</th>
                      <th className={`${th} pr-6`}>Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {fuel.map((fo) => {
                      const cost = num(fo.total_cost);
                      const liters = num(fo.order_status === "issued" ? fo.liters_issued : (fo.liters_requested ?? fo.liters_issued));
                      return (
                        <tr key={fo.id} className="hover:bg-ink-50/60">
                          <td className={`${td} pl-6`}>
                            <Link href={`/fuel/${fo.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{fo.order_number}</Link>
                          </td>
                          <td className={td}>{fo.provider_name || "—"}</td>
                          <td className={td}>{fo.requested_by_name || "—"}</td>
                          <td className={`${td} tabular-nums`}>{liters.toLocaleString(undefined, { maximumFractionDigits: 2 })} L</td>
                          <td className={`${td} font-medium tabular-nums text-ink-900`}>
                            {cost > 0 ? formatCurrencyDisplay(cost, fo.currency || "TZS") : "—"}
                          </td>
                          <td className={td}><FuelStatusPill status={fo.order_status} /></td>
                          <td className={`${td} whitespace-nowrap pr-6 text-ink-500`}>{fo.created_at ? formatDate(fo.created_at) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TotalsBar label="Total paid value" totals={issuedFuel} />
            </>
          )}
        </div>
      </div>
    </TripDetailSection>
  );
}
