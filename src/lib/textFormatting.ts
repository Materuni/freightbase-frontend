/**
 * Text formatting for consistent display — ported from Thosmamis
 * `Frontend/thosmamis_frontend/src/utils/textFormatting.ts`.
 *
 * Converts stored/API strings to title case (e.g. "pending documentation" →
 * "Pending Documentation", "IN_TRANSIT" → "In Transit").
 */

export const ALWAYS_UPPERCASE_DISPLAY_TOKENS: readonly string[] = [
  "SCT",
  "ICD",
  "TPA",
  "BL",
  "PAD",
  "TIR",
  "TRA",
  "VAT",
  "ID",
  "NSSF",
  "HESLB",
  "OSHA",
  "PAYE",
  "SDL",
  "TZS",
  "USD",
  "ZMW",
  "ETA",
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** After title case, restore configured tokens (acronyms) to uppercase. */
export function applyAlwaysUppercaseDisplayTokens(
  str: string,
  tokens: readonly string[] = ALWAYS_UPPERCASE_DISPLAY_TOKENS,
): string {
  if (!str) return str;
  const sorted = [...tokens]
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length);
  let out = str;
  for (const token of sorted) {
    const re = new RegExp(`\\b${escapeRegExp(token)}\\b`, "gi");
    out = out.replace(re, token);
  }
  return out;
}

/**
 * First letter of each word uppercase, rest lowercase.
 * "sinotruck tanzania" → "Sinotruck Tanzania", "TUNDUMA" → "Tunduma"
 */
export function toTitleCase(str: string | null | undefined): string {
  if (str == null || typeof str !== "string") return "";
  const trimmed = str.trim();
  if (!trimmed) return "";
  return trimmed
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Status / catalog labels: underscores → spaces, then title case, then acronyms.
 * "pending_documentation" → "Pending Documentation", "at sct" → "At SCT"
 */
export function formatDisplayLabel(str: string | null | undefined): string {
  if (str == null || typeof str !== "string") return "";
  const s = str.replace(/_/g, " ").trim();
  if (!s) return "";
  return applyAlwaysUppercaseDisplayTokens(toTitleCase(s));
}

/**
 * Client / party names: title case, including text inside parentheses.
 * "ANTOJAM COMPANY LIMITED" → "Antojam Company Limited"
 * "SINOTRUK (tanzania) LTD" → "Sinotruk (Tanzania) Ltd"
 */
export function formatTitleCaseWithParentheses(str: string | null | undefined): string {
  if (str == null || typeof str !== "string") return "";
  const trimmed = str.trim();
  if (!trimmed) return "";
  let out = toTitleCase(trimmed);
  out = out.replace(/\(([^)]+)\)/g, (_: string, inner: string) => `(${toTitleCase(inner.trim())})`);
  return applyAlwaysUppercaseDisplayTokens(out);
}

export function formatClientName(str: string | null | undefined): string {
  return formatTitleCaseWithParentheses(str);
}

/** Dropdown option for a client — display name is title-cased; original kept for search. */
export function toClientSelectOption(c: {
  id: string;
  name: string;
  email?: string | null;
}): { value: string; label: string; description?: string; meta: { rawLabel: string } } {
  return {
    value: c.id,
    label: formatClientName(c.name) || c.name,
    description: c.email ?? undefined,
    meta: { rawLabel: c.name },
  };
}

/** Cash request category: underscores → spaces, title case, preserved acronyms. */
export function formatCashCategoryLabel(str: string | null | undefined): string {
  return formatDisplayLabel(str);
}

/** Shorten long cash category labels in dense tables; full text via `title`. */
export function truncateCashCategoryForTable(value: string, maxLength = 15): string {
  if (!value || value === "—") return value || "—";
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}
