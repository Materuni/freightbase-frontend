"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { IconChevronDown, IconSearch } from "@/components/icons";

interface Destination {
  id: string;
  name: string;
  country?: string;
}

interface DestinationSelectProps {
  label?: string;
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  hint?: string;
}

/** Searchable location picker with type-to-add — mirrors Thosmamis DestinationSelect.
 *  Uses the shared destinations catalog so origin/destination stay consistent for stats. */
export function DestinationSelect({
  label,
  value,
  onChange,
  placeholder = "Select or type to add a location…",
  required = false,
  disabled,
  error,
  hint,
}: DestinationSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchDestinations = useCallback(async (search?: string) => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page_size: "30" };
      if (search?.trim()) params.search = search.trim();
      const { data } = await api.get("/api/v1/destinations/", { params });
      const rows = Array.isArray(data) ? data : (data.results ?? []);
      setDestinations(rows);
    } catch {
      setDestinations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
        setCreateError(null);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => fetchDestinations(query), 250);
    return () => clearTimeout(t);
  }, [open, query, fetchDestinations]);

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  const trimmed = query.trim();
  const filtered = destinations.filter((d) => {
    if (!trimmed) return true;
    const q = trimmed.toLowerCase();
    return d.name.toLowerCase().includes(q) || (d.country?.toLowerCase().includes(q) ?? false);
  });
  const hasExactMatch = filtered.some((d) => d.name.toLowerCase() === trimmed.toLowerCase());
  const showAddOption = !!trimmed && !hasExactMatch && !creating;

  function pick(name: string) {
    onChange(name);
    setOpen(false);
    setQuery("");
    setCreateError(null);
  }

  async function addNew() {
    if (!trimmed) return;
    setCreating(true);
    setCreateError(null);
    try {
      const { data } = await api.post("/api/v1/destinations/", { name: trimmed });
      setDestinations((prev) => [data, ...prev.filter((d) => d.id !== data.id)]);
      pick(data.name);
    } catch (err: any) {
      const detail = err.response?.data;
      if (detail && typeof detail === "object" && detail.name) {
        // Already exists — use the typed name so the trip still saves cleanly.
        pick(trimmed);
        return;
      }
      setCreateError("Couldn't add this location. Try again.");
    } finally {
      setCreating(false);
    }
  }

  const fieldBase =
    "flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-left text-sm shadow-sm outline-none transition focus:ring-4";
  const fieldOk = "border-ink-200 focus:border-brand-500 focus:ring-brand-500/10";
  const fieldErr = "border-error-400 focus:border-error-500 focus:ring-error-500/10";

  return (
    <div className="relative" ref={boxRef}>
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}{required ? " *" : ""}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`${fieldBase} ${error ? fieldErr : fieldOk} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className={`truncate ${value ? "text-ink-800" : "text-ink-400"}`}>
          {value || placeholder}
        </span>
        <IconChevronDown className="h-4 w-4 shrink-0 text-ink-400" />
      </button>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}

      {open && !disabled && (
        <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-lg border border-ink-200 bg-white shadow-lg">
          <div className="relative border-b border-ink-100 p-2">
            <IconSearch className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCreateError(null); }}
              placeholder="Search or type to add…"
              className="w-full rounded-md border border-transparent bg-ink-50 py-2 pl-8 pr-3 text-sm text-ink-800 outline-none focus:border-brand-300"
            />
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {loading && <div className="px-3.5 py-3 text-sm text-ink-400">Loading…</div>}
            {!loading && filtered.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => pick(dest.name)}
                className={`flex w-full flex-col px-3.5 py-2 text-left text-sm hover:bg-ink-50 ${
                  value === dest.name ? "bg-brand-50 text-brand-700" : "text-ink-800"
                }`}
              >
                <span className="font-medium">{dest.name}</span>
                {dest.country && <span className="text-xs text-ink-400">{dest.country}</span>}
              </button>
            ))}
            {!loading && showAddOption && (
              <button
                type="button"
                onClick={addNew}
                disabled={creating}
                className="w-full px-3.5 py-2.5 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
              >
                {creating ? "Adding…" : `+ Add "${trimmed}"`}
              </button>
            )}
            {!loading && filtered.length === 0 && !showAddOption && (
              <div className="px-3.5 py-3 text-sm text-ink-400">No locations found — type a name to add one.</div>
            )}
            {createError && <div className="px-3.5 py-2 text-xs text-error-600">{createError}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
