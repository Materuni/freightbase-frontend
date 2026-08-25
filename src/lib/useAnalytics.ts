"use client";
import { useEffect, useState } from "react";
import { api } from "./api";
import { isWorkspaceNotReadyError, useWorkspaceReady } from "./workspaceStatus";

/** The full /api/v1/analytics/ payload — one cheap aggregation query, reused
 * by the dashboard and every feature list page's stat strip. Each page just
 * picks the slice(s) relevant to it. */
export function useAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const workspaceReady = useWorkspaceReady();

  useEffect(() => {
    if (!workspaceReady) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api.get("/api/v1/analytics/")
      .then((r) => setData(r.data))
      .catch((e) => { if (!isWorkspaceNotReadyError(e)) setData(null); })
      .finally(() => setLoading(false));
  }, [workspaceReady]);
  return { data, loading };
}
