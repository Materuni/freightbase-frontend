"use client";
import Link from "next/link";
import {
  TripDataTable,
  TripTableCell,
  TripTableRow,
  ExpenseStatusPill,
} from "./TripDetailSection";
import type { TransportationExpense, TruckAssignment } from "./types";
import { expenseCategoryLabel, formatDate } from "./formatters";
import { money } from "./money";
import { formatCashCategoryLabel, truncateCashCategoryForTable } from "@/lib/textFormatting";
import { api } from "@/lib/api";
import { RowActionButton } from "@/components/primitives";
import { useState } from "react";

const EXPENSE_COLUMNS = [
  // Who/what first, then the money, then approval → payment → date.
  { key: "category", label: "Category" },
  { key: "created_by", label: "Created by" },
  { key: "truck", label: "Truck" },
  { key: "amount", label: "Amount" },
  { key: "approval", label: "Approval" },
  { key: "payment", label: "Payment" },
  { key: "date", label: "Incurred date" },
  { key: "actions", label: "" },
];

function hasPositiveAmount(value: string | number | null | undefined) {
  if (value == null || value === "") return false;
  const n = Number(value);
  return Number.isFinite(n) && n > 0;
}

function expenseAmount(expense: TransportationExpense) {
  if (expense.payment_status === "paid" && hasPositiveAmount(expense.amount_paid)) {
    return expense.amount_paid;
  }
  if (expense.operational_status === "approved" && hasPositiveAmount(expense.amount_approved)) {
    return expense.amount_approved;
  }
  return expense.amount_requested;
}

function categoryLabel(expense: TransportationExpense) {
  return formatCashCategoryLabel(expense.request_category)
    || expenseCategoryLabel(expense.category);
}

function truckLabel(expense: TransportationExpense, assignments: TruckAssignment[]) {
  if (expense.truck_unit_display) return expense.truck_unit_display;
  if (expense.truck_plate) return expense.truck_plate;
  if (!expense.assignment) return "Trip-level";
  const a = assignments.find((row) => row.id === expense.assignment);
  return a?.truck_unit_display || a?.vehicle_name || "Trip-level";
}

export function TripExpensesTable({
  expenses,
  assignments,
  loading,
  limit,
  emptyMessage = "No cash requests or expenses have been linked to this trip yet.",
}: {
  expenses: TransportationExpense[];
  assignments: TruckAssignment[];
  loading?: boolean;
  limit?: number;
  emptyMessage?: string;
}) {
  const rows = limit ? expenses.slice(0, limit) : expenses;
  const [resyncing, setResyncing] = useState<string | null>(null);

  async function resync(id: string) {
    setResyncing(id);
    try { await api.post(`/api/v1/transportation-expenses/${id}/resync/`); }
    catch (error: any) { window.alert(error.response?.data?.detail ?? "Could not resync this expense."); }
    finally { setResyncing(null); }
  }

  return (
    <TripDataTable
      columns={EXPENSE_COLUMNS}
      loading={loading}
      empty={!loading && rows.length === 0 ? emptyMessage : undefined}
    >
      {rows.map((e) => {
        const categoryFull = categoryLabel(e);
        const categoryDisplay = truncateCashCategoryForTable(categoryFull, 12);
        return (
          <TripTableRow key={e.id}>
            <TripTableCell className="font-medium text-ink-800">
              {e.cash_request ? (
                <Link
                  href={`/cash/${e.cash_request}`}
                  className="block max-w-[12ch] truncate font-semibold text-brand-600 hover:text-brand-700"
                  title={categoryFull}
                >
                  {categoryDisplay}
                </Link>
              ) : (
                <span className="block max-w-[12ch] truncate" title={categoryFull}>
                  {categoryDisplay}
                </span>
              )}
            </TripTableCell>
            <TripTableCell>{e.requested_by_name || "—"}</TripTableCell>
            <TripTableCell className={e.assignment ? "font-semibold text-ink-900" : "text-ink-500"}>
              {truckLabel(e, assignments)}
            </TripTableCell>
            <TripTableCell className="font-medium text-ink-900">
              {money(expenseAmount(e), e.currency)}
            </TripTableCell>
            <TripTableCell>
              <ExpenseStatusPill status={e.operational_status || "pending"} />
            </TripTableCell>
            <TripTableCell>
              <ExpenseStatusPill status={e.payment_status || "not_paid"} />
            </TripTableCell>
            <TripTableCell className="whitespace-nowrap">{formatDate(e.incurred_at || e.created_at)}</TripTableCell>
            <TripTableCell>
              <RowActionButton tone="ink" disabled={resyncing === e.id} onClick={() => resync(e.id)}>
                {resyncing === e.id ? "Syncing…" : "Resync"}
              </RowActionButton>
            </TripTableCell>
          </TripTableRow>
        );
      })}
    </TripDataTable>
  );
}
