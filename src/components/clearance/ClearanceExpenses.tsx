"use client";
import { FuelStatusPill } from "@/components/fuel/format";
import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { Badge, Button } from "@/components/primitives";
import { IconCash, IconFuel } from "@/components/icons";
import type { CashRequest } from "@/components/cash/types";
import { formatClearanceMoney, formatClearanceDate } from "./format";
import { formatCashCategoryLabel } from "@/lib/textFormatting";
import { cashPaidAmount, moneyNum as num, totalsByCurrency, type ClearanceFuelOrder } from "./clearanceMoney";

/** Section header used inside the card: tinted icon tile, title, helper, action. */
function SubHeader({ icon, tone, title, subtitle, action, as: Tag = "h3" }: {
  icon: ReactNode; tone: string; title: string; subtitle: string; action?: ReactNode; as?: "h2" | "h3";
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&>svg]:h-5 [&>svg]:w-5 ${tone}`}>{icon}</span>
        <div>
          <Tag className="text-base font-semibold text-ink-900">{title}</Tag>
          <p className="text-sm text-ink-500">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

/** Grey footer bar with per-currency totals, flush with the card edges. */
function TotalsBar({ label, totals }: { label: string; totals: [string, number][] }) {
  return (
    <div className="-mx-6 mt-3 border-t border-ink-200 bg-ink-50/70 px-6 py-4">
      <p className="text-right text-sm text-ink-600">
        <span className="font-semibold text-ink-500">{label}: </span>
        <span className="font-medium tabular-nums text-ink-900">
          {totals.length === 0 ? "—" : totals.map(([currency, total]) => formatClearanceMoney(total, currency)).join(" · ")}
        </span>
      </p>
    </div>
  );
}

function EmptyBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink-200 p-6 text-center text-sm text-ink-500">{children}</div>
  );
}

const th = "px-5 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-5 py-4 text-sm text-ink-700";

export function ClearanceExpensesSection({ fileId, cash, fuel, loading }: {
  fileId: string;
  cash: CashRequest[];
  fuel: ClearanceFuelOrder[];
  loading: boolean;
}) {
  // Paid in full, or the part paid so far -- the same rule as "Spent so far".
  const paidCash = useMemo(() => totalsByCurrency(cash, (cr) => [cr.currency || "TZS", cashPaidAmount(cr)]), [cash]);

  const issuedFuel = useMemo(() => totalsByCurrency(fuel, (fo) =>
    fo.order_status === "issued" ? [fo.currency || "TZS", num(fo.total_cost)] : null), [fuel]);

  const fuelStats = useMemo(() => ({
    orders: fuel.length,
    liters: fuel.reduce((s, fo) => s + num(fo.liters_issued ?? fo.liters_requested), 0),
    issued: fuel.filter((fo) => fo.order_status === "issued").length,
    pending: fuel.filter((fo) => fo.order_status === "pending" || fo.order_status === "approved").length,
  }), [fuel]);

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="border-b border-ink-200 px-6 py-4">
        <SubHeader
          as="h2"
          icon={<IconCash />}
          tone="bg-accent-50 text-accent-600"
          title="Expenses & financials"
          subtitle="Cash requests, disbursements and fuel linked to this clearance file."
          action={
            <Link href={`/cash/create?type=clearance&clearance_file=${fileId}`}>
              <Button>Raise cash request</Button>
            </Link>
          }
        />
      </div>

      <div className="space-y-6 p-6">
        {/* ── Cash requests ─────────────────────────────── */}
        {loading ? (
          <p className="text-sm text-ink-400">Loading expenses…</p>
        ) : cash.length === 0 ? (
          <EmptyBox>No cash requests or expenses have been linked to this file yet.</EmptyBox>
        ) : (
          <div>
            <div className="-mx-6 overflow-x-auto">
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
                  {cash.map((cr) => {
                    const category = formatCashCategoryLabel(cr.category_name) || cr.request_number || "—";
                    return (
                      <tr key={cr.id} className="hover:bg-ink-50/60">
                        <td className={`${td} pl-6`}>
                          <Link href={`/cash/${cr.id}`} className="block max-w-[18ch] truncate font-semibold text-brand-600 hover:text-brand-700" title={category}>
                            {category}
                          </Link>
                        </td>
                        <td className={td}>{cr.requested_by_name || cr.requested_by_email || "—"}</td>
                        <td className={`${td} font-medium tabular-nums text-ink-900`}>
                          {formatClearanceMoney(num(cr.amount_requested), cr.currency || "TZS")}
                        </td>
                        <td className={td}><Badge value={cr.approval_status || "pending"} /></td>
                        <td className={td}><Badge value={cr.payment_status || "not_paid"} /></td>
                        <td className={`${td} whitespace-nowrap pr-6 text-ink-500`}>{formatClearanceDate(cr.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TotalsBar label="Total paid amount" totals={paidCash} />
          </div>
        )}

        {/* ── Fuel orders ───────────────────────────────── */}
        <div className="border-t border-ink-200 pt-6">
          <SubHeader
            icon={<IconFuel />}
            tone="bg-warning-50 text-warning-600"
            title="Fuel orders"
            subtitle="Fuel orders linked to this clearance file."
            action={
              <Link href="/fuel">
                <Button variant="secondary">Manage fuel orders</Button>
              </Link>
            }
          />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-600">
            <span>Total orders: <strong className="text-ink-900">{fuelStats.orders}</strong></span>
            <span>Total litres: <strong className="text-ink-900">{fuelStats.liters.toLocaleString(undefined, { maximumFractionDigits: 2 })} L</strong></span>
            <span>Paid: <strong className="text-success-700">{fuelStats.issued}</strong></span>
            <span>Pending / approval: <strong className="text-warning-700">{fuelStats.pending}</strong></span>
          </div>
          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-ink-400">Loading fuel orders…</p>
            ) : fuel.length === 0 ? (
              <EmptyBox>No fuel orders have been linked to this file yet.</EmptyBox>
            ) : (
              <>
                <div className="-mx-6 overflow-x-auto">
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
                        return (
                          <tr key={fo.id} className="hover:bg-ink-50/60">
                            <td className={`${td} pl-6`}>
                              <Link href={`/fuel/${fo.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{fo.order_number}</Link>
                            </td>
                            <td className={td}>{fo.provider_name || "—"}</td>
                            <td className={td}>{fo.requested_by_name || "—"}</td>
                            <td className={`${td} tabular-nums`}>
                              {num(fo.liters_issued ?? fo.liters_requested).toLocaleString(undefined, { maximumFractionDigits: 2 })} L
                            </td>
                            <td className={`${td} font-medium tabular-nums text-ink-900`}>
                              {cost > 0 ? formatClearanceMoney(cost, fo.currency || "TZS") : "—"}
                            </td>
                            <td className={td}><FuelStatusPill status={fo.order_status} /></td>
                            <td className={`${td} whitespace-nowrap pr-6 text-ink-500`}>{formatClearanceDate(fo.created_at)}</td>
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
      </div>
    </div>
  );
}
