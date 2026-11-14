"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { apiList } from "./collections";

/** Rows per page on every list page: 25 to start, then 50, 75 or 100. */
export const DEFAULT_PAGE_SIZE = 25;
export const PAGE_SIZE_OPTIONS = [25, 50, 75, 100];

export function withPageParams(path: string, page: number, pageSize: number) {
  const qIndex = path.indexOf("?");
  const base = qIndex === -1 ? path : path.slice(0, qIndex);
  const params = new URLSearchParams(qIndex === -1 ? "" : path.slice(qIndex + 1));
  params.set("page", String(page));
  params.set("page_size", String(pageSize));
  return `${base}?${params.toString()}`;
}

export function paginateLocal<T>(items: T[], page: number, pageSize: number) {
  const count = items.length;
  const totalPages = Math.max(1, Math.ceil(count / pageSize) || 1);
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    pageItems: items.slice(start, start + pageSize),
    count,
    totalPages,
    page: safePage,
  };
}

/** First page (or unpaginated array) — for dropdowns and small lookups. */
export function useList<T = any>(path: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { const { data } = await api.get(path); setItems(apiList<T>(data)); }
    catch (e: any) { setError(e.response?.data?.detail ?? "Failed to load"); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { items, loading, error, reload };
}

/** List pages: sends ``page`` / ``page_size`` and returns ``count``. */
export function usePagedList<T = any>(path: string, page: number, pageSize: number, enabled = true) {
  const pagedPath = useMemo(() => withPageParams(path, page, pageSize), [path, page, pageSize]);
  const [items, setItems] = useState<T[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!enabled) {
      setLoading(true);
      return;
    }
    setLoading(true); setError(null);
    try {
      const { data } = await api.get(pagedPath);
      if (Array.isArray(data)) {
        setCount(data.length);
        const start = (page - 1) * pageSize;
        setItems(data.slice(start, start + pageSize));
      } else {
        const results = apiList<T>(data);
        setItems(results);
        setCount(typeof data.count === "number" ? data.count : results.length);
      }
    } catch (e: any) {
      setItems([]);
      setCount(0);
      setError(e.response?.data?.detail ?? "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [pagedPath, enabled, page, pageSize]);
  useEffect(() => { reload(); }, [reload]);
  return { items, count, loading, error, reload };
}
