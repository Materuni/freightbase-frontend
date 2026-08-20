"use client";
import { useEffect, useMemo, useRef, useState } from "react";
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
  onChange: (value: string, option?: SearchableOption) => void;
  /** Remote list endpoint — omit when passing preloaded `options`. */
  endpoint?: string;
  mapItem?: (item: any) => SearchableOption;
  /** Preloaded options — filtered client-side (categories, small lookups). */
  options?: SearchableOption[];
  loadingOptions?: boolean;
  params?: Record<string, string | number | undefined>;
  disabled?: boolean;
  error?: string;
  hint?: string;
  emptyHint?: string;
  minSearchLength?: number;
  /** Shown when `value` is set but not yet in the loaded options (prefill). */
  initialOption?: SearchableOption | null;
}

/** Type-to-search combobox — remote API search or local filter over preloaded options. */
export function SearchableSelect({
  label, placeholder = "Search…", value, onChange, endpoint, mapItem, options: staticOptions,
  loadingOptions = false, params, disabled, error, hint, emptyHint, minSearchLength = 0,
  initialOption,
}: SearchableSelectProps) {
  const isLocal = staticOptions !== undefined;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [remoteOptions, setRemoteOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<SearchableOption | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value) {
      setSelected(null);
      return;
    }
    if (isLocal) {
      const found = staticOptions.find((o) => o.value === value);
      if (found) setSelected(found);
      else if (initialOption?.value === value) setSelected(initialOption);
      return;
    }
    if (initialOption?.value === value) setSelected(initialOption);
  }, [value, isLocal, staticOptions, initialOption]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (isLocal || !open || !endpoint || !mapItem) return;
    const trimmed = query.trim();
    if (minSearchLength > 0 && trimmed.length < minSearchLength) {
      setRemoteOptions([]);
      setLoading(false);
      return;
    }
    const t = setTimeout(() => {
      setLoading(true);
      const qp: Record<string, string> = { page_size: "20" };
      if (trimmed) qp.search = trimmed;
      if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qp[k] = String(v);
      api.get(endpoint, { params: qp })
        .then((r) => {
          const raw = r.data;
          const results = Array.isArray(raw) ? raw : (raw.results ?? []);
          setRemoteOptions(results.map(mapItem));
        })
        .catch(() => setRemoteOptions([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [isLocal, open, query, endpoint, mapItem, minSearchLength, JSON.stringify(params)]);

  const filteredLocal = useMemo(() => {
    if (!isLocal) return [];
    const q = query.trim().toLowerCase();
    if (!q) return staticOptions;
    return staticOptions.filter((o) =>
      o.label.toLowerCase().includes(q) || (o.description?.toLowerCase().includes(q) ?? false),
    );
  }, [isLocal, staticOptions, query]);

  const displayOptions = isLocal ? filteredLocal : remoteOptions;
  const isLoading = isLocal ? loadingOptions : loading;
  const waitingForSearch = !isLocal && minSearchLength > 0 && query.trim().length < minSearchLength;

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
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-ink-200 bg-white shadow-lg">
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
            {waitingForSearch && (
              <div className="px-3.5 py-3 text-sm text-ink-400">
                {emptyHint ?? `Type at least ${minSearchLength} character${minSearchLength === 1 ? "" : "s"} to search…`}
              </div>
            )}
            {!waitingForSearch && isLoading && <div className="px-3.5 py-3 text-sm text-ink-400">Loading…</div>}
            {!waitingForSearch && !isLoading && displayOptions.length === 0 && (
              <div className="px-3.5 py-3 text-sm text-ink-400">{emptyHint ?? "No matches."}</div>
            )}
            {!waitingForSearch && !isLoading && displayOptions.map((opt) => (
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
