/** Shared money formatter for the Trips module. */
export function money(n: number | string | null | undefined, currency = "TZS") {
  return `${currency} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
