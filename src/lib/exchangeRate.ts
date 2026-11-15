"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface ExchangeRateSetting {
  tzs_per_usd: string | null;
  updated_by_name: string | null;
  updated_at: string | null;
}

let cached: Promise<ExchangeRateSetting | null> | null = null;

/** Workspace default TZS/USD rate. Cached for the page session; call `refreshDefaultExchangeRate` after saving. */
export function fetchDefaultExchangeRate(): Promise<ExchangeRateSetting | null> {
  if (!cached) {
    cached = api.get<ExchangeRateSetting>("/api/v1/exchange-rate-settings/")
      .then((r) => r.data)
      .catch(() => { cached = null; return null; });
  }
  return cached;
}

export function refreshDefaultExchangeRate(setting: ExchangeRateSetting) {
  cached = Promise.resolve(setting);
}

/** The default rate as a number (1 USD = n TZS), or null while loading / when not set. */
export function useDefaultExchangeRate(): number | null {
  const [rate, setRate] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetchDefaultExchangeRate().then((s) => {
      const n = parseFloat(s?.tzs_per_usd ?? "");
      if (alive) setRate(Number.isFinite(n) && n > 0 ? n : null);
    });
    return () => { alive = false; };
  }, []);
  return rate;
}
