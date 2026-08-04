"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export function useList<T = any>(path: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { const { data } = await api.get(path); setItems(data.results ?? data); }
    catch (e: any) { setError(e.response?.data?.detail ?? "Failed to load"); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { items, loading, error, reload };
}
