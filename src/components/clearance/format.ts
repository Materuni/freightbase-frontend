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

const STATUS_ACRONYMS = new Set(["sct", "tpa", "icd", "bl", "pad", "tir"]);

export function titleCase(value: string | null | undefined) {
  if (!value) return "";
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const bare = word.replace(/[^a-z0-9]/g, "");
      if (STATUS_ACRONYMS.has(bare)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function personLabel(name?: string | null, email?: string | null) {
  return (name || "").trim() || email || "—";
}

export function copyText(text: string) {
  return navigator.clipboard.writeText(text);
}
