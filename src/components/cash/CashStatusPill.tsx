/**
 * Cash request statuses on the list, as Thosmamis' CashRequests page draws
 * them: a rounded pill, no dot, title-case label, Thosmamis' own colours.
 * The payment-method chip beside the payment status (e.g. "Cash") is grey.
 */
const PILLS: Record<string, [string, string]> = {
  // approval
  pending: ["Pending", "bg-yellow-50 text-yellow-700"],
  approved: ["Approved", "bg-green-50 text-green-700"],
  rejected: ["Rejected", "bg-red-50 text-red-700"],
  partially_approved: ["Partially Approved", "bg-blue-50 text-blue-700"],
  // payment
  paid: ["Paid", "bg-green-50 text-green-700"],
  not_paid: ["Not Paid", "bg-red-50 text-red-700"],
  partially_paid: ["Partially Paid", "bg-amber-50 text-amber-800"],
};

const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export function CashStatusPill({ value }: { value: string | null | undefined }) {
  const key = String(value ?? "").toLowerCase();
  const [label, tone] = PILLS[key] ?? [titleCase(key) || "—", "bg-gray-50 text-gray-700"];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}
