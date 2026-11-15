import type { ChangeEvent, InputHTMLAttributes } from "react";
import { Field } from "@/components/primitives";
import { getAmountPlaceholder, maskAmountInput } from "@/lib/amountFormatting";

const compactClass =
  "w-full min-w-[7rem] rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-sm text-ink-800 outline-none placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

/** Thousand-separated amount input. Use `type="text"` — native number inputs reject commas. */
export function AmountInput({
  value,
  currency,
  onValueChange,
  label,
  hint,
  error,
  compact: isCompact = false,
  ...props
}: {
  value: string;
  currency: string;
  onValueChange: (display: string) => void;
  label?: string;
  hint?: string;
  error?: string;
  compact?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const onChange = (e: ChangeEvent<HTMLInputElement>) => onValueChange(maskAmountInput(e.target.value, currency));
  if (isCompact || !label) {
    return (
      <input
        className={compactClass}
        aria-label={label || "Amount"}
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={getAmountPlaceholder(currency)}
        onChange={onChange}
        {...props}
      />
    );
  }
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      type="text"
      inputMode="decimal"
      value={value}
      placeholder={getAmountPlaceholder(currency)}
      onChange={onChange}
      {...props}
    />
  );
}
