"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { TripFinancialSummary } from "./types";

export function useTripFinancialSummary(tripId: string | undefined) {
  const [summary, setSummary] = useState<TripFinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!tripId) return;
    setLoading(true);
    setError(null);
    api.get(`/api/v1/trips/${tripId}/financial-summary/`)
      .then((r) => setSummary(r.data))
      .catch(() => {
        setSummary(null);
        setError("Couldn't load financial summary.");
      })
      .finally(() => setLoading(false));
  }, [tripId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { summary, loading, error, reload };
}
