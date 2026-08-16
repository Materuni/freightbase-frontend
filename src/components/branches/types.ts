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
  status: string;
  created_at?: string;
}

export interface BranchTransaction {
  id: string;
  branch: string;
  destination_branch: string | null;
  transaction_type: string;
  currency: string;
  amount: string;
  status: string;
  current_status: string;
  balance_before: string | null;
  balance_after: string | null;
  description: string;
  created_by: string | null;
  decided_by: string | null;
  created_at: string;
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
  return txn.status === "Pending" && ["deposit", "transfer_out"].includes(txn.transaction_type);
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
