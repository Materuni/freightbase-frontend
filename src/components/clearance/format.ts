export function formatClearanceDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "—";
  }
}

export function formatClearanceDateTime(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-GB");
  } catch {
    return "—";
  }
}

export function formatClearanceMoney(amount: number, currency: string) {
  if (currency === "USD") {
    return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${currency} ${Math.round(amount).toLocaleString()}`;
}

export function formatMoneyField(value: string | number | null | undefined) {
  const n = parseFloat(String(value ?? 0).replace(/,/g, ""));
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export { formatDisplayLabel as titleCase } from "@/lib/textFormatting";

export function personLabel(name?: string | null, email?: string | null) {
  return (name || "").trim() || email || "—";
}

export function copyText(text: string) {
  return navigator.clipboard.writeText(text);
}

/**
 * What a file's workflow status means, in words someone outside the office
 * could follow. The stored values ("Assigned", "Pending", "Not Assigned")
 * are the old system's shorthand and say little on their own.
 *
 * Kept to two or three words: the list cuts anything longer with "…".
 *
 * tone: "waiting" — nobody has picked the file up yet, so it can sit unseen;
 * "done" and "gone" speak for themselves; everything else is work in hand.
 */
export const FILE_STATUS_WORDS: Record<string, { label: string; tone?: "waiting" | "done" | "gone"; withPerson?: string }> = {
  Opened: { label: "Not sent yet" },
  Sent: { label: "Sent, waiting", tone: "waiting", withPerson: "To" },
  Submitted: { label: "Submitted, waiting", tone: "waiting", withPerson: "To" },
  "Not Assigned": { label: "No officer yet", tone: "waiting", withPerson: "With" },
  Assigned: { label: "In progress", withPerson: "By" },
  Pending: { label: "With HOD", withPerson: "With" },
  Pending_under_finance: { label: "With Finance", withPerson: "With" },
  Pending_under_md: { label: "With the MD" },
  Closed: { label: "Closed", tone: "done" },
  Delete: { label: "Deleted", tone: "gone" },
};

export function fileStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  return FILE_STATUS_WORDS[status]?.label ?? status.replace(/_/g, " ");
}

