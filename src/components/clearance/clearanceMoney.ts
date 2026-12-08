"use client";
import { useCallback, useEffect, useState } from "react";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import type { CashRequest } from "@/components/cash/types";

/** Fuel order fields the clearance page reads (apps/fuel/serializers/fuel_order.py). */
export interface ClearanceFuelOrder {
  id: string;
  order_number: string;
  clearance_file: string | null;
  provider_name: string | null;
  requested_by_name: string | null;
  order_status: string;
  liters_requested: string;
  liters_issued: string | null;
  currency: string;
  total_cost: string;
  created_at: string;
}

export const moneyNum = (v: string | number | null | undefined) => {
  const n = parseFloat(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/** Cash requests and fuel orders linked to one clearance file, loaded once for the page. */
export function useClearanceFileMoney(fileId: string) {
  const [cash, setCash] = useState<CashRequest[]>([]);
  const [fuel, setFuel] = useState<ClearanceFuelOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([
      fetchAllListItems<CashRequest>(`/api/v1/cash-requests/?clearance_file=${fileId}`).catch(() => [] as CashRequest[]),
      fetchAllListItems<ClearanceFuelOrder>(`/api/v1/fuel-orders/?clearance_file=${fileId}`).catch(() => [] as ClearanceFuelOrder[]),
    ])
      .then(([cashRows, fuelRows]) => {
        setCash(cashRows);
        // Guard on the client too, in case the API ignores the filter.
        setFuel(fuelRows.filter((fo) => String(fo.clearance_file) === String(fileId)));
      })
      .finally(() => setLoading(false));
  }, [fileId]);

  useEffect(() => { void load(); }, [load]);

  return { cash, fuel, loading, reload: load };
}

/** What a cash request actually paid out: paid in full, or the part paid so far. */
export function cashPaidAmount(cr: CashRequest) {
  if (cr.payment_status === "paid") {
    const paid = moneyNum(cr.amount_paid);
    return paid > 0 ? paid : moneyNum(cr.amount_requested);
  }
  if (cr.payment_status === "partially_paid") return moneyNum(cr.amount_paid);
  return 0;
}

export function totalsByCurrency<T>(rows: T[], pick: (row: T) => [currency: string, amount: number] | null) {
  const m = new Map<string, number>();
  for (const row of rows) {
    const hit = pick(row);
    if (!hit || !hit[1]) continue;
    m.set(hit[0], (m.get(hit[0]) ?? 0) + hit[1]);
  }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export interface ClearanceMoneySummary {
  currency: "USD" | "TZS";
  billed: number;
  spent: number;
  profit: number;
  /** TZS and USD spending could not be combined because the file has no rate. */
  missingRate: boolean;
}

/**
 * Billed vs spent, same rule as Thosmamis' money_summary / the Financial report:
 * billed = agreed quote + agency fee + debt note; spent = cash requests paid
 * (fully or partly) plus issued fuel, converted at the file's TZS/USD rate.
 * ZMW is left out of the conversion. Null for ZMW files.
 */
export function clearanceMoneySummary(
  file: { currency: string; quotation_agreed: string; agency_fee: string; debt_note: string; dollar_rate: string | null },
  cash: CashRequest[],
  fuel: ClearanceFuelOrder[],
): ClearanceMoneySummary | null {
  const cur = (file.currency || "TZS").toUpperCase();
  if (cur !== "USD" && cur !== "TZS") return null;
  const spentBy: Record<string, number> = { TZS: 0, USD: 0 };
  for (const cr of cash) {
    const c = (cr.currency || "TZS").toUpperCase();
    if (c in spentBy) spentBy[c] += cashPaidAmount(cr);
  }
  for (const fo of fuel) {
    if (fo.order_status !== "issued") continue;
    const c = (fo.currency || "TZS").toUpperCase();
    if (c in spentBy) spentBy[c] += moneyNum(fo.total_cost);
  }
  const rate = moneyNum(file.dollar_rate);
  const other = cur === "USD" ? "TZS" : "USD";
  const otherAmount = spentBy[other];
  const missingRate = otherAmount > 0 && !(rate > 0);
  const converted = rate > 0 ? (cur === "USD" ? otherAmount / rate : otherAmount * rate) : 0;
  const spent = spentBy[cur] + converted;
  const billed = moneyNum(file.quotation_agreed) + moneyNum(file.agency_fee) + moneyNum(file.debt_note);
  return { currency: cur, billed, spent, profit: billed - spent, missingRate };
}
