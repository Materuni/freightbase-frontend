/** Shared money formatter for the Cash module — whole units, thousands
 * separators, currency code prefix. Kept in one place so every cash screen
 * (list, detail, three modals) formats identically. */
export function money(n: number | string | null | undefined, currency = "TZS") {
  return `${currency} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
