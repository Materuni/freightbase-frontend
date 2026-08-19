"use client";
import { useState, type ReactNode } from "react";
import { IconSearch, IconFilter, IconChevronDown } from "@/components/icons";

export function countActiveFilters(values: Record<string, string | null | undefined | boolean>) {
  return Object.values(values).filter((v) => v != null && String(v).trim() !== "" && v !== false).length;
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
    <div role="region" className="w-full rounded-xl border border-ink-200 bg-ink-50/80 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </div>
  );
}

/** Search always visible; extra filters sit behind the Filters toggle. */
export function ListFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  activeFilterCount = 0,
  onClear,
  trailing,
  children,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  activeFilterCount?: number;
  onClear?: () => void;
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hasFilters = Boolean(children);

  return (
    <div className="mb-4 flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm text-ink-700 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10"
          />
        </div>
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
      {hasFilters && <FilterStripPanel open={open}>{children}</FilterStripPanel>}
    </div>
  );
}

export const filterFieldClass =
  "w-full rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-700 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10";
