export type BillingKind = "clearance" | "transport";

export type BillingTab = "to_invoice" | "no_financials" | "draft" | "owed" | "overdue" | "paid" | "invoices";

export interface BillingSummaryRow {
  currency: string;
  to_invoice: string;
  owed: string;
  overdue: string;
  ageing: Partial<Record<"no_due_date" | "current" | "d1_30" | "d31_60" | "d60_plus", string>>;
}

/** A file or trip whose agreed amount is not yet fully on invoices. */
export interface BillingSourceRow {
  kind: "file" | "trip";
  id: string;
  ref: string;
  client: string;
  client_name: string | null;
  currency: string;
  agreed: string;
  invoiced: string;
  not_invoiced: string;
  /** Where the file / trip stands (No financials tab). */
  stage?: string;
}

export interface BillingInvoiceRow {
  kind: "invoice";
  id: string;
  invoice_number: string;
  source_id: string | null;
  ref: string | null;
  client: string;
  client_name: string | null;
  currency: string;
  invoice_date: string;
  due_date: string | null;
  total_amount: string;
  paid_amount: string;
  outstanding_amount: string;
  state: "draft" | "unpaid" | "part_paid" | "overdue" | "paid" | "cancelled";
  days_overdue: number;
}

export interface BillingResponse {
  tab: BillingTab;
  counts: Record<BillingTab, number> & { payments?: number };
  summary: BillingSummaryRow[];
  count: number;
  results: Array<BillingSourceRow | BillingInvoiceRow>;
}

export function money(currency: string, value: string | number | null | undefined) {
  const n = Number(value || 0);
  const digits = currency === "USD" ? 2 : 0;
  return `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** "15/11/2026", the way Thosmamis' lists show dates. */
export function shortDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function apiDetail(error: any, fallback: string) {
  const data = error?.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (data && typeof data === "object") {
    const first = Object.values(data)[0];
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
  }
  return fallback;
}

/** Where an invoice opens: under its department's Billing page (so the
 * sidebar stays on Clearance / Transport → Billing), else Finance → Invoices.
 * `from` is where Back returns to. */
export function invoiceHref(id: string, kind?: BillingKind | null, from?: { href: string; label: string }) {
  const base = kind === "clearance" ? "/clearance/billing/invoices" : kind === "transport" ? "/trips/billing/invoices" : "/invoices";
  const q = from ? `?from=${encodeURIComponent(from.href)}&fromLabel=${encodeURIComponent(from.label)}` : "";
  return `${base}/${id}${q}`;
}
