/** Branch + transaction shapes from apps/branches serializers. */

export interface Branch {
  id: string;
  name: string;
  branch_code: string;
  country: string;
  email: string;
  phone: string;
  physical_address: string;
  balance_tzs: string;
  balance_usd: string;
  balance_kwacha: string;
  is_head_office: boolean;
  parent_branch: string | null;
  manager: string | null;
  manager_name?: string | null;
  parent_branch_name?: string | null;
  sub_branches_count?: number;
  authorized_users_count?: number;
  status: string;
  created_at?: string;
}

export interface BranchTransaction {
  id: string;
  branch: string;
  branch_name?: string;
  destination_branch: string | null;
  destination_branch_name?: string | null;
  transaction_type: string;
  currency: string;
  /** cash | bank | mobile | cheque */
  payment_method?: string;
  amount: string;
  status: string;
  current_status: string;
  balance_before: string | null;
  balance_after: string | null;
  /** What it did to the branch balance: in, out, or none (pending, rejected,
   * a bank/cheque payment, or the reversal of one). From the server. */
  balance_effect?: "in" | "out" | "none";
  description: string;
  created_by: string | null;
  created_by_name?: string | null;
  decided_by: string | null;
  decided_by_name?: string | null;
  created_at: string;
}

/** What a single transaction paid for — only on GET /branch-transactions/<id>/. */
export interface BranchTransactionSource {
  kind: string;
  label: string;
  id: string;
  title: string;
  description?: string;
  category?: string | null;
  currency?: string;
  amount_requested?: string;
  amount_approved?: string;
  amount_paid?: string;
  payment_status?: string;
  requested_by?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
}

export interface BranchTransactionDetail extends BranchTransaction {
  principal_amount: string | null;
  fee_amount: string | null;
  source: BranchTransactionSource | null;
}

const METHOD_LABEL: Record<string, string> = { cash: "Cash", bank: "Bank", mobile: "Mobile", cheque: "Cheque" };
export function methodLabel(method: string | null | undefined) {
  return method ? METHOD_LABEL[method] ?? method : "—";
}

/** What each transaction type is called and which way the money goes. */
const TRANSACTION_META: Record<string, { label: string; direction: "in" | "out" | "none" }> = {
  deposit: { label: "Deposit", direction: "in" },
  transfer_in: { label: "Transfer in", direction: "in" },
  reversal: { label: "Reversal", direction: "in" },
  expense: { label: "Expense", direction: "out" },
  transfer_out: { label: "Transfer out", direction: "out" },
  external_payment: { label: "Bank payment", direction: "none" },
  adjustment_in: { label: "Adjustment up", direction: "in" },
  adjustment_out: { label: "Adjustment down", direction: "out" },
};

export function transactionMeta(type: string) {
  return TRANSACTION_META[type] ?? { label: type.replace(/_/g, " "), direction: "none" as const };
}

/** What a transaction did to its branch balance. The server says so
 * (`balance_effect`); the type's direction is only a fallback for an older
 * response, and only for approved rows. Summing in − out of these over a
 * branch's whole history gives its balance less what it opened with. */
export function balanceEffect(txn: Pick<BranchTransaction, "status" | "transaction_type" | "balance_effect">): "in" | "out" | "none" {
  if (txn.balance_effect) return txn.balance_effect;
  return txn.status === "Active" ? transactionMeta(txn.transaction_type).direction : "none";
}

/** Where a transaction stands, in words. */
export function transactionStatus(txn: Pick<BranchTransaction, "status" | "current_status">): { label: string; tone: "waiting" | "done" | "gone" } {
  if (txn.status === "Pending") return { label: "Pending", tone: "waiting" };
  if (txn.status === "Canceled") return { label: txn.current_status || "Rejected", tone: "gone" };
  return { label: txn.current_status || "Approved", tone: "done" };
}

/** 14/11/2026 — day first, as dates are written here. */
export function formatDay(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export interface BranchBalanceRow {
  id: string;
  name: string;
  branch_code: string;
  balance_tzs: string;
  balance_usd: string;
  balance_kwacha: string;
}

export function formatBranchMoney(v: string | number | null | undefined, currency = "TZS") {
  const n = Number(v ?? 0);
  return `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: currency === "USD" ? 2 : 0 })}`;
}

export function countryLabel(code: string) {
  if (code === "ZM") return "Zambia";
  if (code === "TZ") return "Tanzania";
  return code;
}

export function isPendingApproval(txn: Pick<BranchTransaction, "status" | "transaction_type">) {
  return txn.status === "Pending" && ["deposit", "transfer_out", "adjustment_in", "adjustment_out"].includes(txn.transaction_type);
}

export function parseApiError(err: unknown): string {
  const ax = err as { response?: { data?: unknown } };
  const d = ax.response?.data;
  if (typeof d === "string") return d;
  if (d && typeof d === "object") {
    const o = d as Record<string, unknown>;
    if (typeof o.detail === "string") return o.detail;
    return Object.entries(o)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : String(v)}`)
      .join(" · ");
  }
  return "Request failed.";
}
