"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { IconSearch, IconChevronDown, IconCheck } from "@/components/icons";

export interface SearchableOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchableSelectProps {
  label?: string;
  placeholder?: string;
  value: string;
  /** Called with the chosen id and the full option (so callers can read its
   * description/other fields without a second lookup). */
  onChange: (value: string, option?: SearchableOption) => void;
  /** List endpoint — queried as `${endpoint}?search=<query>&page_size=20`
   * plus any static `params`. Must return either an array or `{results:[]}`
   * (both DRF shapes used across this backend). */
  endpoint: string;
  /** Maps one raw API item to a flat option. */
  mapItem: (item: any) => SearchableOption;
  /** Extra static query params, e.g. `{ ordering: "-created_at" }`. Falsy
   * values are omitted, so this also works to conditionally add a filter. */
  params?: Record<string, string | number | undefined>;
  disabled?: boolean;
  error?: string;
  hint?: string;
  emptyHint?: string;
}

/** Type-to-search combobox for linking a form field to a record from a
 * potentially large table (trips, clearance files, vehicles) — Thosmamis's
 * `SearchableSelect` pattern, ported since this codebase's own `BranchPicker`
 * only works because the branch list is always small. Loads a first page on
 * open (so there's something to see immediately) and re-queries the same
 * endpoint's `?search=` as the user types. */
export function SearchableSelect({
  label, placeholder = "Search…", value, onChange, endpoint, mapItem, params, disabled, error, hint, emptyHint,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<SearchableOption | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Reset the shown label if the caller clears `value` out from under us
  // (e.g. switching request type resets the linked record).
  useEffect(() => { if (!value) setSelected(null); }, [value]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      setLoading(true);
      const qp: Record<string, string> = { page_size: "20" };
      if (query) qp.search = query;
      if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qp[k] = String(v);
      api.get(endpoint, { params: qp })
        .then((r) => {
          const raw = r.data;
          const results = Array.isArray(raw) ? raw : (raw.results ?? []);
          setOptions(results.map(mapItem));
        })
        .catch(() => setOptions([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query, endpoint, JSON.stringify(params)]);

  function pick(opt: SearchableOption) {
    setSelected(opt);
    onChange(opt.value, opt);
    setOpen(false);
    setQuery("");
  }

  const fieldBase =
    "flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm outline-none transition focus:ring-4";
  const fieldOk = "border-ink-200 focus:border-brand-500 focus:ring-brand-500/10";
  const fieldErr = "border-error-400 focus:border-error-500 focus:ring-error-500/10";

  return (
    <div className="relative" ref={boxRef}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`${fieldBase} ${error ? fieldErr : fieldOk} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className={`truncate ${selected ? "text-ink-800" : "text-ink-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <IconChevronDown className="h-4 w-4 shrink-0 text-ink-400" />
      </button>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}

      {open && !disabled && (
        <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-ink-200 bg-white shadow-lg">
          <div className="relative border-b border-ink-100 p-2">
            <IconSearch className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search…"
              className="w-full rounded-lg border border-transparent bg-ink-50 py-2 pl-8 pr-3 text-sm text-ink-800 outline-none focus:border-brand-300"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {loading && <div className="px-3.5 py-3 text-sm text-ink-400">Searching…</div>}
            {!loading && options.length === 0 && (
              <div className="px-3.5 py-3 text-sm text-ink-400">{emptyHint ?? "No matches."}</div>
            )}
            {!loading && options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => pick(opt)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm hover:bg-ink-50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink-800">{opt.label}</span>
                  {opt.description && <span className="block truncate text-xs text-ink-400">{opt.description}</span>}
                </span>
                {selected?.value === opt.value && <IconCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
