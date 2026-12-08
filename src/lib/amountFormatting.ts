/** Display/API amount helpers — mirrors Thosmamis amountFormatting.ts. */

export function formatAmountForDisplay(value: string | number, currency: string): string {
  if (!value) return "";
  const cleanValue = String(value).replace(/[,\s]/g, "");
  const numValue = parseFloat(cleanValue);
  if (Number.isNaN(numValue)) return String(value);
  if (currency === "USD") {
    return numValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return Math.round(numValue).toLocaleString("en-US");
}

export function parseAmountFromDisplay(displayValue: string): string {
  if (!displayValue) return "";
  return displayValue.replace(/[,\s]/g, "");
}

export function getAmountPlaceholder(currency: string): string {
  return currency === "USD" ? "0.00" : "0";
}

export function validateFormattedAmount(value: string, currency: string): { isValid: boolean; error?: string } {
  if (!value) return { isValid: false, error: "Amount is required." };
  const cleanValue = parseAmountFromDisplay(value);
  const numValue = parseFloat(cleanValue);
  if (Number.isNaN(numValue)) return { isValid: false, error: "Enter a valid number." };
  if (numValue <= 0) return { isValid: false, error: "Amount must be greater than 0." };
  if (currency !== "USD" && cleanValue.includes(".")) {
    return { isValid: false, error: "This currency does not support decimal places." };
  }
  return { isValid: true };
}

export function formatAmountForAPI(displayValue: string): string {
  return parseAmountFromDisplay(displayValue);
}

/**
 * Thousand separators while typing (Thosmamis formatAmountWhileTyping).
 * formatAmountForDisplay is for finished figures: for USD it always shows two
 * decimals, so typing "1" became "1.00" with the cursor after the zeros. This
 * keeps what was typed: commas on the thousands, one decimal point and up to two
 * decimals. TZS and ZMW stay whole numbers; an unknown currency allows decimals.
 */
export function formatAmountWhileTyping(value: string | number, currency: string): string {
  const raw = String(value ?? "").replace(/[,\s]/g, "");
  if (!raw) return "";
  const allowDecimals = currency !== "TZS" && currency !== "ZMW";
  let cleaned = allowDecimals ? raw.replace(/[^\d.]/g, "") : raw.split(".")[0].replace(/[^\d]/g, "");
  if (allowDecimals) {
    const dot = cleaned.indexOf(".");
    if (dot !== -1) cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
  }
  const [intRaw, decPart] = cleaned.split(".");
  const intPart = intRaw.replace(/^0+(?=\d)/, "");
  const grouped = intPart ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : decPart !== undefined ? "0" : "";
  return decPart === undefined ? grouped : `${grouped}.${decPart.slice(0, 2)}`;
}

/** Re-apply thousand separators as the user types. Use with `type="text"` + `inputMode="decimal"` — not `type="number"`, which rejects commas. */
export function maskAmountInput(raw: string, currency: string): string {
  return formatAmountWhileTyping(raw, currency);
}
