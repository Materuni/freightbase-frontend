/**
 * Thosmamis InvoiceStatusPill: the payment state only — Draft, Unpaid,
 * Partially paid, Paid or Cancelled. Lateness is not a status; the Due
 * column says "N days late".
 */
const PILL: Record<string, [string, string]> = {
  draft: ["Draft", "bg-ink-100 text-ink-700"],
  unpaid: ["Unpaid", "bg-brand-50 text-brand-700"],
  part_paid: ["Partially paid", "bg-warning-50 text-warning-700"],
  paid: ["Paid", "bg-success-50 text-success-700"],
  cancelled: ["Cancelled", "bg-ink-100 text-ink-500 line-through"],
};

export function paymentState(status: string, paid: string | number | null | undefined, total?: string | number | null) {
  const p = Number(paid || 0);
  if (status === "cancelled") return "cancelled";
  if (status === "paid" || (total != null && Number(total) > 0 && p >= Number(total))) return "paid";
  if (status === "draft" && p <= 0) return "draft";
  return p > 0 ? "part_paid" : "unpaid";
}

export function InvoiceStatusPill({ status, paid, total, className = "" }: {
  /** invoice_status (draft/sent/partially_paid/paid/cancelled) or a billing row state. */
  status: string;
  paid?: string | number | null;
  total?: string | number | null;
  className?: string;
}) {
  const [label, tone] = PILL[paymentState(status, paid, total)];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone} ${className}`}>{label}</span>;
}
