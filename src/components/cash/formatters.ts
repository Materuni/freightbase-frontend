import type { CashRequest } from "./types";

export function requestTypeLabel(cr: Pick<CashRequest, "is_office_request" | "is_file_request" | "is_transportation_request">) {
  if (cr.is_file_request) return "Clearance";
  if (cr.is_transportation_request) return "Transportation";
  if (cr.is_office_request) return "Office";
  return "General";
}

export function paymentMethodLabel(method: string) {
  const labels: Record<string, string> = {
    cash: "Cash",
    bank: "Bank transfer",
    cheque: "Cheque",
    mobile: "Mobile money",
  };
  return labels[method] ?? method;
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  return withTime ? d.toLocaleString() : d.toLocaleDateString();
}

export function remainingToPay(cr: Pick<CashRequest, "amount_approved" | "amount_paid">) {
  return Math.max(Number(cr.amount_approved) - Number(cr.amount_paid), 0);
}
