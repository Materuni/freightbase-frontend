"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

/** The full /api/v1/analytics/ payload — one cheap aggregation query, reused
 * by the dashboard and every feature list page's stat strip. Each page just
 * picks the slice(s) relevant to it. */
export function useAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/api/v1/analytics/").then((r) => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return { data, loading };
}
