"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { withPageParams } from "./useList";

export type TabCountSpec = {
  key: string;
  params?: Record<string, string | undefined>;
  /** Override list path (e.g. `/api/v1/salaries/mine/`). */
  path?: string;
};

function extractCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object" && typeof (data as { count?: unknown }).count === "number") {
    return (data as { count: number }).count;
  }
  return 0;
}

/**
 * Lightweight per-tab totals (page_size=1) so list ribbons can show counts
 * the way Thosmamis does. Shared search/filters apply; each tab's params
 * override colliding keys.
 */
export function useTabCounts(
  endpoint: string,
  tabs: TabCountSpec[],
  sharedParams: Record<string, string | undefined>,
  enabled = true,
  refreshKey: string | number = 0,
): Record<string, number> {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const signature = useMemo(
    () => JSON.stringify({ endpoint, tabs, sharedParams, refreshKey }),
    [endpoint, tabs, sharedParams, refreshKey],
  );

  useEffect(() => {
    const parsed = JSON.parse(signature) as {
      endpoint: string;
      tabs: TabCountSpec[];
      sharedParams: Record<string, string | undefined>;
    };
    if (!enabled || parsed.tabs.length === 0) return;

    let cancelled = false;
    const shared: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.sharedParams || {})) {
      if (v) shared[k] = v;
    }

    (async () => {
      try {
        const results = await Promise.all(
          parsed.tabs.map(async (tab) => {
            const params = new URLSearchParams();
            for (const [k, v] of Object.entries(shared)) {
              if (tab.params && Object.prototype.hasOwnProperty.call(tab.params, k)) continue;
              params.set(k, v);
            }
            for (const [k, v] of Object.entries(tab.params ?? {})) {
              if (v) params.set(k, v);
            }
            const base = (tab.path ?? parsed.endpoint).split("?")[0];
            const qs = params.toString();
            const path = qs ? `${base}?${qs}` : base;
            const { data } = await api.get(withPageParams(path, 1, 1));
            return [tab.key, extractCount(data)] as const;
          }),
        );
        if (!cancelled) setCounts(Object.fromEntries(results));
      } catch {
        // Keep the last successful counts rather than flashing zeros.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [signature, enabled]);

  return counts;
}
