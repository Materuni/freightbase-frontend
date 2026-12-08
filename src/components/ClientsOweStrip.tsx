"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card } from "@/components/primitives";

interface Owed {
  currency: string;
  outstanding: string;
  invoices: number;
  overdue: string;
  overdue_invoices: number;
}

function amount(value: string) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/**
 * What clients owe, one card per currency (amounts in different currencies
 * are never added together), with how much of it is past its due date. Counts
 * the same invoices as the list's Outstanding and Overdue tabs.
 */
export function ClientsOweStrip({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rows, setRows] = useState<Owed[] | null>(null);

  useEffect(() => {
    api.get("/api/v1/invoices/receivables/")
      .then((r) => setRows(Array.isArray(r.data?.by_currency) ? r.data.by_currency : []))
      .catch(() => setRows(null));
  }, [refreshKey]);

  if (!rows) return null;
  if (rows.length === 0) {
    return <p className="mb-4 text-sm text-ink-500">Clients owe nothing on sent invoices.</p>;
  }
  return (
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <Card key={row.currency} className="p-4">
          <div className="text-xs font-medium text-ink-500">Clients owe · {row.currency}</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-ink-900">{row.currency} {amount(row.outstanding)}</div>
          <div className="mt-1 text-xs text-ink-500">
            {row.invoices} {row.invoices === 1 ? "invoice" : "invoices"}
            {row.overdue_invoices > 0 && (
              <span className="text-error-600"> · {row.currency} {amount(row.overdue)} overdue ({row.overdue_invoices})</span>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
