/** Client-side expense/cash aggregations for trip finance dashboard. */

import type { TransportationExpense } from "@/components/trips/types";

export type CurrencyTotals = {
  requested: number;
  approved: number;
  paid: number;
};

export type CategoryBreakdownRow = {
  category: string;
  currency: string;
  requested: number;
  approved: number;
  paid: number;
};

function hasPositive(value: string | number | null | undefined) {
  if (value == null || value === "") return false;
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}

function expensePaidAmount(expense: TransportationExpense): number {
  if (expense.payment_status === "paid" && hasPositive(expense.amount_paid)) {
    return Number(expense.amount_paid);
  }
  if (["approved", "paid"].includes(expense.operational_status) && hasPositive(expense.amount_approved)) {
    return Number(expense.amount_approved);
  }
  return 0;
}

function expenseApprovedAmount(expense: TransportationExpense): number {
  if (["approved", "paid"].includes(expense.operational_status) && hasPositive(expense.amount_approved)) {
    return Number(expense.amount_approved);
  }
  if (hasPositive(expense.amount_requested)) return Number(expense.amount_requested);
  return 0;
}

function categoryLabel(expense: TransportationExpense): string {
  return expense.request_category || expense.category || "Uncategorized";
}

export function aggregateCategoryBreakdown(expenses: TransportationExpense[]): CategoryBreakdownRow[] {
  const map = new Map<string, CategoryBreakdownRow>();
  for (const e of expenses) {
    if (e.operational_status === "cancelled") continue;
    const key = `${categoryLabel(e)}::${e.currency || "TZS"}`;
    const row = map.get(key) ?? {
      category: categoryLabel(e),
      currency: e.currency || "TZS",
      requested: 0,
      approved: 0,
      paid: 0,
    };
    row.requested += Number(e.amount_requested || 0);
    row.approved += expenseApprovedAmount(e);
    row.paid += expensePaidAmount(e);
    map.set(key, row);
  }
  return Array.from(map.values()).sort((a, b) => a.category.localeCompare(b.category));
}

export interface CashRequestRow {
  id: string;
  currency: string;
  amount_requested: string;
  amount_approved: string | null;
  amount_paid: string | null;
  approval_status: string;
  payment_status: string;
}

export function aggregateCashRequestsByCurrency(rows: CashRequestRow[]): Record<string, CurrencyTotals> {
  const map: Record<string, CurrencyTotals> = {};
  for (const r of rows) {
    if (r.approval_status === "rejected") continue;
    const currency = r.currency || "TZS";
    if (!map[currency]) map[currency] = { requested: 0, approved: 0, paid: 0 };
    map[currency].requested += Number(r.amount_requested || 0);
    map[currency].approved += Number(r.amount_approved || 0);
    map[currency].paid += Number(r.amount_paid || 0);
  }
  return map;
}

export function sumCurrencyTotals(totals: Record<string, CurrencyTotals>, field: keyof CurrencyTotals): number {
  return Object.values(totals).reduce((acc, row) => acc + row[field], 0);
}
