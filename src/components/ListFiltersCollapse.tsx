"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { IconSearch, IconFilter, IconChevronDown } from "@/components/icons";
import { DateRangeSelector } from "@/components/form/DateRangeSelector";

export function countActiveFilters(values: Record<string, string | null | undefined | boolean>) {
  return Object.entries(values).filter(([k, v]) => (
    !k.endsWith("__label") && v != null && String(v).trim() !== "" && v !== false
  )).length;
}

export function FilterToggleButton({
  open,
  onToggle,
  activeFilterCount = 0,
  label = "Filters",
}: {
  open: boolean;
  onToggle: () => void;
  activeFilterCount?: number;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-3.5 text-sm font-medium text-ink-700 hover:bg-ink-50"
    >
      <IconFilter className="h-4 w-4 text-ink-500" />
      {label}
      {activeFilterCount > 0 && (
        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700">
          {activeFilterCount}
        </span>
      )}
      <IconChevronDown className={`h-4 w-4 text-ink-400 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

export function FilterStripPanel({ open, children }: { open: boolean; children: ReactNode }) {
  if (!open) return null;
  return (
    <div role="region" className="relative z-30 w-full rounded-xl border border-ink-200 bg-ink-50/80 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </div>
  );
}

export type ListTabItem = {
  key: string;
  label: string;
  count?: number;
  tone?: "brand" | "green" | "orange" | "blue" | "ink";
};

const BADGE_TONE: Record<NonNullable<ListTabItem["tone"]>, string> = {
  brand: "bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-600",
  green: "bg-success-50 px-2 py-0.5 text-xs font-medium text-success-600",
  orange: "bg-warning-50 px-2 py-0.5 text-xs font-medium text-warning-600",
  blue: "bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700",
  ink: "bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600",
};

function tabTone(tab: ListTabItem, index: number): NonNullable<ListTabItem["tone"]> {
  if (tab.tone) return tab.tone;
  const key = tab.key.toLowerCase();
  if (key === "all" || index === 0) return "brand";
  if (["active", "paid", "issued", "closed", "sent", "available", "completed", "approved"].includes(key)) return "green";
  if (["pending", "unpaid", "overdue", "not_paid", "maintenance"].includes(key)) return "orange";
  if (key === "my") return "blue";
  return "ink";
}

/** TailAdmin-style pill tab bar that sits on the list card, below search. */
export function ListTabRibbon({
  items,
  value,
  onChange,
}: {
  items: ListTabItem[];
  value: string;
  onChange: (key: string) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="border-b border-ink-200 px-5 py-4">
      <div className="rounded-t-xl border border-ink-200 p-3">
        <nav className="flex overflow-x-auto rounded-lg bg-ink-100 p-1 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-white [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-ink-200">
          {items.map((tab, index) => {
            const active = value === tab.key;
            const showCount = tab.count != null;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onChange(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                  active ? "bg-white text-ink-900 shadow-sm" : "bg-transparent text-ink-600 hover:text-ink-800"
                }`}
              >
                {tab.label}
                {showCount && (
                  <span className={`inline-flex items-center justify-center rounded-full ${BADGE_TONE[tabTone(tab, index)]}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

/** Label above a filter control so every strip field reads the same. */
export function FilterField({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>
      {children}
    </label>
  );
}

/** Search always visible; extra filters sit behind the Filters toggle; tabs sit below. */
export function FilterDateRange({
  label,
  after,
  before,
  onAfter,
  onBefore,
  disabled,
}: {
  label: string;
  after: string;
  before: string;
  onAfter: (value: string) => void;
  onBefore: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <DateRangeSelector
      id={id}
      label={label}
      start={after}
      end={before}
      disabled={disabled}
      onChange={({ start, end }) => {
        onAfter(start);
        onBefore(end);
      }}
    />
  );
}

export function ListFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  activeFilterCount = 0,
  onClear,
  trailing,
  tabs,
  embedded = false,
  defaultOpen = false,
  children,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  activeFilterCount?: number;
  onClear?: () => void;
  trailing?: ReactNode;
  tabs?: ReactNode;
  /** Inside a list Card: padded search band, no outer margin. */
  embedded?: boolean;
  /** Open the strip on mount (e.g. restored filters). */
  defaultOpen?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hasFilters = Boolean(children);
  const didAutoOpen = useRef(false);
  useEffect(() => {
    if (defaultOpen && !didAutoOpen.current) {
      setOpen(true);
      didAutoOpen.current = true;
    }
  }, [defaultOpen]);

  return (
    <div className={embedded ? "relative z-20 w-full min-w-0" : "relative z-20 mb-4 flex w-full min-w-0 flex-col"}>
      <div className={`flex flex-col gap-3 ${embedded ? "border-b border-ink-200 px-5 py-4" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-ink-800 shadow-sm outline-none placeholder:font-normal placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
            />
          </div>
          {(hasFilters || trailing) && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {hasFilters && activeFilterCount > 0 && onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  className="rounded-xl px-3 py-2.5 text-xs font-semibold text-ink-500 hover:bg-ink-100"
                >
                  Clear filters
                </button>
              )}
              {hasFilters && (
                <FilterToggleButton open={open} onToggle={() => setOpen((v) => !v)} activeFilterCount={activeFilterCount} />
              )}
              {trailing}
            </div>
          )}
        </div>
        {hasFilters && <FilterStripPanel open={open}>{children}</FilterStripPanel>}
      </div>
      {tabs}
    </div>
  );
}

export const filterFieldClass =
  "w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm font-medium text-ink-800 shadow-sm outline-none placeholder:font-normal placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400";
