/**
 * Fallback placeholder for a form field that is generated from a config spec
 * (`ResourcePage` form fields, `ApiWorkbench` resources/actions) rather than
 * written out by hand. Those specs may still set `placeholder` explicitly —
 * this only fills the gap so no generated input renders as an empty box.
 *
 * Hand-written `<Field>` / `<TextArea>` usages should keep passing their own
 * `placeholder`, which reads better than anything derived from a label.
 */
export function fieldPlaceholder(label: string, type?: string): string {
  const clean = label
    .replace(/\s*\*$/, "")
    .replace(/\s*\((optional|required)\)\s*$/i, "")
    .trim();
  const l = clean.toLowerCase();

  if (type === "date") return "YYYY-MM-DD";
  if (/e-?mail/.test(l)) return "name@company.com";
  if (/phone|mobile|telephone/.test(l)) return "+255 712 345 678";
  if (/\bids?\b/.test(l)) return "Comma-separated IDs";
  if (/latitude/.test(l)) return "e.g. -6.7924";
  if (/longitude/.test(l)) return "e.g. 39.2083";
  if (/amount|price|balance|salary|\bfee\b|charge|limit|\brate\b|cost|total|litre|liter/.test(l)) return "0.00";
  if (/odometer|sequence|order|term|months|year|quantity|count|level|\bdays?\b/.test(l)) return "0";
  if (/reason/.test(l)) return "Explain why";
  if (/notes?|comment|remark/.test(l)) return `Add ${l}…`;
  if (/description/.test(l)) return "Add a short description";
  if (/reference|invoice number|receipt/.test(l)) return "e.g. TXN-4821";
  if (/\bcode\b/.test(l)) return "Short code, e.g. FIN";
  if (/city|location|station|warehouse/.test(l)) return "e.g. Dar es Salaam";
  if (/country/.test(l)) return "e.g. Tanzania";
  if (type === "number") return "0";
  return `Enter ${l}`;
}
