"use client";
import { useCallback, useEffect, useState } from "react";

export type FilterValues = Record<string, string>;

function isLabelKey(key: string) {
  return key.endsWith("__label");
}

export function stripFilterParams(values: FilterValues): FilterValues {
  const out: FilterValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (isLabelKey(k) || v == null || String(v).trim() === "") continue;
    out[k] = String(v);
  }
  return out;
}

export function loadStoredFilters(key: string): FilterValues {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: FilterValues = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v == null) continue;
      const s = String(v).trim();
      if (s) out[k] = s;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStoredFilters(key: string, values: FilterValues) {
  if (typeof window === "undefined") return;
  const cleaned = stripFilterParams(values);
  const labels: FilterValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (isLabelKey(k) && v?.trim() && values[k.replace(/__label$/, "")]) labels[k] = v;
  }
  const payload = { ...cleaned, ...labels };
  if (Object.keys(payload).length === 0) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, JSON.stringify(payload));
}

export function usePersistedFilters(key: string | undefined) {
  const [values, setValues] = useState<FilterValues>({});
  const [ready, setReady] = useState(!key);

  useEffect(() => {
    if (key) setValues(loadStoredFilters(key));
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!key || !ready) return;
    saveStoredFilters(key, values);
  }, [key, values, ready]);

  const clear = useCallback(() => {
    setValues({});
    if (key && typeof window !== "undefined") sessionStorage.removeItem(key);
  }, [key]);

  return { values, setValues, clear, ready };
}
