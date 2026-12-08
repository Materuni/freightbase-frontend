import { Card } from "@/components/primitives";
import { money, type BillingSummaryRow } from "@/components/billing/types";

const AGES: Array<{ key: keyof BillingSummaryRow["ageing"]; label: string; bar: string }> = [
  { key: "current", label: "Not yet due", bar: "bg-brand-500" },
  { key: "d1_30", label: "1–30 days late", bar: "bg-warning-500" },
  { key: "d31_60", label: "31–60 days late", bar: "bg-accent-600" },
  { key: "d60_plus", label: "Over 60 days late", bar: "bg-error-500" },
  { key: "no_due_date", label: "No due date", bar: "bg-ink-300" },
];

/**
 * What clients owe on this page, one card per currency (never added
 * together): the total, how much is late, how old it is, and what has not
 * been invoiced yet. Counts the same rows as the tabs below.
 */
export function ClientsOweCards({ rows, toInvoiceLabel }: { rows: BillingSummaryRow[]; toInvoiceLabel: string }) {
  if (rows.length === 0) return null;
  return (
    <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => {
        const owed = Number(row.owed || 0);
        const overdue = Number(row.overdue || 0);
        const toInvoice = Number(row.to_invoice || 0);
        const ages = AGES.map((a) => ({ ...a, value: Number(row.ageing?.[a.key] || 0) })).filter((a) => a.value > 0);
        return (
          <Card key={row.currency} className="p-4">
            <div className="text-xs font-medium text-ink-500">Clients owe · {row.currency}</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-ink-900">{money(row.currency, owed)}</div>
            {owed > 0 && (
              <div
                className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-ink-100"
                role="img"
                aria-label={ages.map((a) => `${a.label}: ${money(row.currency, a.value)}`).join("; ")}
              >
                {ages.map((a) => (
                  <span key={a.key} className={a.bar} style={{ width: `${(a.value / owed) * 100}%` }} title={`${a.label}: ${money(row.currency, a.value)}`} />
                ))}
              </div>
            )}
            <div className="mt-2 space-y-0.5 text-xs text-ink-500">
              {overdue > 0
                ? <div className="text-error-600">{money(row.currency, overdue)} overdue</div>
                : owed > 0 ? <div>Nothing overdue</div> : null}
              {toInvoice > 0 && <div>{money(row.currency, toInvoice)} {toInvoiceLabel}</div>}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
