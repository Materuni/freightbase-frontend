"use client";

import { Select } from "@/components/primitives";

export const COMPANY_SIZE_OPTIONS = [
  { value: "", label: "Select team size (optional)" },
  { value: "1-10", label: "1–10 employees" },
  { value: "11-25", label: "11–25 employees" },
  { value: "26-50", label: "26–50 employees" },
  { value: "51-100", label: "51–100 employees" },
  { value: "100+", label: "100+ employees" },
] as const;

export function CompanySizeField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      label="Company size"
      name="company_size"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      hint="Helps us tailor your workspace experience."
    >
      {COMPANY_SIZE_OPTIONS.map((opt) => (
        <option key={opt.value || "unset"} value={opt.value}>{opt.label}</option>
      ))}
    </Select>
  );
}
