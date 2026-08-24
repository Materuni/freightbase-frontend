"use client";
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "@/components/icons";

export function MultiSelect({
  label, hint, values, onChange, options, disabled, placeholder = "Select…",
}: {
  label?: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function toggle(value: string) {
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  }

  return (
    <div ref={boxRef} className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (!disabled) setOpen((v) => !v); }}
        className="flex min-h-[2.75rem] w-full items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-left text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:opacity-60"
      >
        <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {values.length === 0 && <span className="px-0.5 py-1 text-ink-400">{placeholder}</span>}
          {values.map((id) => {
            const o = options.find((opt) => opt.value === id);
            return (
              <span key={id} className="inline-flex items-center gap-1 rounded-full bg-ink-100 py-0.5 pl-2.5 pr-1.5 text-xs font-medium text-ink-800">
                {o?.label ?? id}
              <span
                role="button"
                tabIndex={-1}
                className="grid h-4 w-4 place-items-center rounded-full text-ink-400 hover:bg-ink-200 hover:text-ink-700"
                onClick={(e) => { e.stopPropagation(); toggle(id); }}
              >
                ×
              </span>
            </span>
            );
          })}
        </span>
        <IconChevronDown className={`h-4 w-4 shrink-0 text-ink-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && !disabled && (
        <div className="relative z-30">
          <ul className="absolute top-1.5 max-h-56 w-full overflow-auto rounded-lg border border-ink-200 bg-white py-1 shadow-lg">
            {options.length === 0 && (
              <li className="px-3.5 py-2 text-sm text-ink-400">No departments left to add.</li>
            )}
            {options.map((o) => {
              const on = values.includes(o.value);
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    onClick={() => toggle(o.value)}
                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-ink-50 ${on ? "font-medium text-ink-900" : "text-ink-700"}`}
                  >
                    {o.label}
                    {on && <IconCheck className="h-4 w-4 text-brand-600" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </div>
  );
}
