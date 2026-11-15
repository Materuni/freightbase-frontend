"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";
import { IconSearch, IconChevronDown, IconCheck } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";

export interface SearchableOption {
  value: string;
  label: string;
  description?: string;
  meta?: Record<string, unknown>;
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
  /** Format option labels (e.g. client names). Clients API endpoints default to title case. */
  formatLabel?: (label: string) => string;
  /**
   * Inline “+ Add "name"” — shown only when the user has typed a name that
   * is not already in the list (Thosmamis DestinationSelect / ServiceProviderSelect).
   * Create with that name and return the new option so it is selected immediately.
   */
  onCreate?: (name: string) => Promise<SearchableOption>;
}

function isClientsEndpoint(endpoint?: string): boolean {
  return Boolean(endpoint && /\/clients\/?(\?|$)/.test(endpoint));
}

function applyLabelFormat(
  opt: SearchableOption,
  format?: (label: string) => string,
): SearchableOption {
  if (!format || !opt.label) return opt;
  const formatted = format(opt.label) || opt.label;
  if (formatted === opt.label) return opt;
  return {
    ...opt,
    label: formatted,
    meta: { ...opt.meta, rawLabel: opt.meta?.rawLabel ?? opt.label },
  };
}

function optionMatchesName(opt: SearchableOption, name: string): boolean {
  const q = name.trim().toLowerCase();
  if (!q) return false;
  if (opt.label.toLowerCase() === q) return true;
  const raw = typeof opt.meta?.rawLabel === "string" ? opt.meta.rawLabel : "";
  return raw.toLowerCase() === q;
}

function createErrorMessage(err: any): string {
  const d = err?.response?.data;
  if (d?.name) return Array.isArray(d.name) ? String(d.name[0]) : String(d.name);
  if (typeof d?.detail === "string") return d.detail;
  return "Couldn't create this item.";
}

/** Type-to-search combobox — remote API search or local filter over preloaded options. */
export function SearchableSelect({
  label, placeholder = "Search…", value, onChange, endpoint, mapItem, options: staticOptions,
  loadingOptions = false, params, disabled, error, hint, emptyHint, minSearchLength = 0,
  initialOption, formatLabel, onCreate,
}: SearchableSelectProps) {
  const isLocal = staticOptions !== undefined;
  const labelFormatter = formatLabel ?? (isClientsEndpoint(endpoint) ? formatClientName : undefined);
  const formattedInitial = useMemo(
    () => (initialOption ? applyLabelFormat(initialOption, labelFormatter) : initialOption),
    [initialOption, labelFormatter],
  );
  const formattedStatic = useMemo(
    () => staticOptions?.map((o) => applyLabelFormat(o, labelFormatter)),
    [staticOptions, labelFormatter],
  );
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [remoteOptions, setRemoteOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SearchableOption | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // The list is drawn on <body>, against its field: a card or window that
  // clips (overflow) can't cut it off or make itself scroll.
  const [at, setAt] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);

  useEffect(() => {
    if (!value) {
      setSelected(null);
      return;
    }
    if (isLocal) {
      const found = formattedStatic?.find((o) => o.value === value);
      if (found) setSelected(found);
      else if (formattedInitial?.value === value) setSelected(formattedInitial);
      return;
    }
    if (formattedInitial?.value === value) setSelected(formattedInitial);
  }, [value, isLocal, formattedStatic, formattedInitial]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (boxRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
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
          setRemoteOptions(
            (results.map(mapItem).filter(Boolean) as SearchableOption[]).map((o) =>
              applyLabelFormat(o, labelFormatter),
            ),
          );
        })
        .catch(() => setRemoteOptions([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [isLocal, open, query, endpoint, mapItem, minSearchLength, labelFormatter, JSON.stringify(params)]);

  const filteredLocal = useMemo(() => {
    if (!isLocal || !formattedStatic) return [];
    const q = query.trim().toLowerCase();
    if (!q) return formattedStatic;
    return formattedStatic.filter((o) => {
      const raw = typeof o.meta?.rawLabel === "string" ? o.meta.rawLabel : "";
      return (
        o.label.toLowerCase().includes(q)
        || (o.description?.toLowerCase().includes(q) ?? false)
        || raw.toLowerCase().includes(q)
      );
    });
  }, [isLocal, formattedStatic, query]);

  const displayOptions = isLocal ? filteredLocal : remoteOptions;
  const isLoading = isLocal ? loadingOptions : loading;
  const waitingForSearch = !isLocal && minSearchLength > 0 && query.trim().length < minSearchLength;
  const trimmedQuery = query.trim();
  const hasExactMatch = displayOptions.some((o) => optionMatchesName(o, trimmedQuery));
  const showAddOption = Boolean(onCreate && trimmedQuery && !hasExactMatch && !waitingForSearch && !isLoading);
  const addLabel = labelFormatter ? (labelFormatter(trimmedQuery) || trimmedQuery) : trimmedQuery;

  function pick(opt: SearchableOption) {
    setSelected(opt);
    onChange(opt.value, opt);
    setOpen(false);
    setQuery("");
    setCreateError(null);
  }

  async function handleCreate() {
    if (!onCreate || !trimmedQuery || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await onCreate(trimmedQuery);
      pick(applyLabelFormat(created, labelFormatter));
    } catch (err) {
      setCreateError(createErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  useLayoutEffect(() => {
    if (!open) { setAt(null); return; }
    // Re-checked every frame while open: the field can move by scrolling (the
    // page panel, a window, anything) or by the form shifting under it, and
    // only some of that fires scroll events. It only re-renders when it moved.
    let frame = 0;
    let last = "";
    function place() {
      const box = triggerRef.current?.getBoundingClientRect();
      if (box) {
        // The field left the screen: close rather than float over other content.
        if (box.bottom < 0 || box.top > window.innerHeight) { setOpen(false); return; }
        const listHeight = 300;
        const below = window.innerHeight - box.bottom;
        const up = below < listHeight && box.top > below;
        const next = { left: Math.round(box.left), width: Math.round(box.width), top: Math.round(up ? box.top - 6 : box.bottom + 6), up };
        const key = `${next.left}|${next.width}|${next.top}|${next.up}`;
        if (key !== last) { last = key; setAt(next); }
      }
      frame = requestAnimationFrame(place);
    }
    place();
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const fieldBase =
    "flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-left text-sm shadow-sm outline-none transition focus:ring-4";
  const fieldOk = "border-ink-200 focus:border-brand-500 focus:ring-brand-500/10";
  const fieldErr = "border-error-400 focus:border-error-500 focus:ring-error-500/10";

  return (
    <div className="relative" ref={boxRef}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`${fieldBase} ${error ? fieldErr : fieldOk} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className={`truncate ${selected ? "font-medium text-ink-800" : "text-ink-400"}`}>
          {selected ? applyLabelFormat(selected, labelFormatter).label : placeholder}
        </span>
        <IconChevronDown className="h-4 w-4 shrink-0 text-ink-400" />
      </button>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}

      {open && !disabled && at && typeof document !== "undefined" && createPortal(
        <div
          ref={listRef}
          style={{ left: at.left, top: at.top, width: at.width }}
          className={`fixed z-[210] overflow-hidden rounded-lg border border-ink-200 bg-white shadow-lg ${at.up ? "-translate-y-full" : ""}`}
        >
          <div className="relative border-b border-ink-100 p-2">
            <IconSearch className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (createError) setCreateError(null);
              }}
              placeholder={onCreate ? "Search or type to add…" : "Type to search…"}
              className="w-full rounded-md border border-transparent bg-ink-50 py-2 pl-8 pr-3 text-sm text-ink-800 outline-none focus:border-brand-300"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {waitingForSearch && (
              <div className="px-3.5 py-3 text-sm text-ink-400">
                {emptyHint ?? `Type at least ${minSearchLength} character${minSearchLength === 1 ? "" : "s"} to search…`}
              </div>
            )}
            {!waitingForSearch && isLoading && <div className="px-3.5 py-3 text-sm text-ink-400">Loading…</div>}
            {!waitingForSearch && !isLoading && displayOptions.length === 0 && !showAddOption && (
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
            {showAddOption && (
              <button
                type="button"
                disabled={creating}
                onClick={handleCreate}
                className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
              >
                {creating ? "Adding…" : `+ Add "${addLabel}"`}
              </button>
            )}
            {createError && (
              <p className="px-3.5 py-2 text-xs font-medium text-error-600">{createError}</p>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
