"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  type CurrencyCode,
  SUPPORTED_FX_CURRENCIES,
  buildFxRatesPayload,
  buildFxRatesState,
  computeStoredFxValue,
  determineFxFieldConfigs,
  formatFxRatesSummary,
  validateFxRates,
} from "@/lib/fxRates";
import {
  buildFxOverrideDisplayState,
  getStoredRateDisplay,
} from "@/lib/tripFxDisplay";
import { Button, Field, Select } from "@/components/primitives";
import { TripDetailSection } from "./TripDetailSection";
import type { Trip } from "./types";

export type TripFxState = {
  viewCurrency: CurrencyCode;
  fxOverrides: Record<CurrencyCode, string>;
  effectiveFxRates: Record<CurrencyCode, number>;
};

function formatFxMetaDate(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function useTripFxState(trip: Trip): {
  tripCurrency: CurrencyCode;
  fxConfigs: ReturnType<typeof determineFxFieldConfigs>;
  viewCurrency: CurrencyCode;
  setViewCurrency: (c: CurrencyCode) => void;
  fxOverrides: Record<CurrencyCode, string>;
  setFxOverrides: React.Dispatch<React.SetStateAction<Record<CurrencyCode, string>>>;
  effectiveFxRates: Record<CurrencyCode, number>;
  storedRatesSummary: string[];
} {
  const tripCurrency = (trip.currency || "TZS") as CurrencyCode;
  const fxConfigs = useMemo(() => determineFxFieldConfigs(tripCurrency), [tripCurrency]);
  const [viewCurrency, setViewCurrency] = useState<CurrencyCode>(tripCurrency);
  const [fxOverrides, setFxOverrides] = useState<Record<CurrencyCode, string>>(() =>
    buildFxOverrideDisplayState(tripCurrency, trip.fx_rates, determineFxFieldConfigs(tripCurrency)),
  );

  useEffect(() => {
    setViewCurrency(tripCurrency);
    setFxOverrides(buildFxOverrideDisplayState(tripCurrency, trip.fx_rates, determineFxFieldConfigs(tripCurrency)));
  }, [trip.id, tripCurrency, trip.fx_rates]);

  const effectiveFxRates = useMemo(() => {
    const stored = buildFxRatesState(tripCurrency, trip.fx_rates ?? undefined);
    const map = {} as Record<CurrencyCode, number>;
    SUPPORTED_FX_CURRENCIES.forEach((c) => { map[c] = c === tripCurrency ? 1 : NaN; });
    fxConfigs.forEach((config) => {
      const overrideRaw = fxOverrides[config.currency];
      if (overrideRaw) {
        const displayVal = Number(overrideRaw);
        if (Number.isFinite(displayVal) && displayVal > 0) {
          const storedVal = Number(computeStoredFxValue(config, tripCurrency, displayVal));
          if (Number.isFinite(storedVal) && storedVal > 0) {
            map[config.currency] = storedVal;
            return;
          }
        }
      }
      const numeric = Number(stored[config.currency]);
      map[config.currency] = Number.isFinite(numeric) && numeric > 0 ? numeric : NaN;
    });
    return map;
  }, [tripCurrency, trip.fx_rates, fxOverrides, fxConfigs]);

  const storedRatesSummary = useMemo(
    () => formatFxRatesSummary(tripCurrency, trip.fx_rates, fxConfigs),
    [tripCurrency, trip.fx_rates, fxConfigs],
  );

  return {
    tripCurrency,
    fxConfigs,
    viewCurrency,
    setViewCurrency,
    fxOverrides,
    setFxOverrides,
    effectiveFxRates,
    storedRatesSummary,
  };
}

export function TripCurrencyPanel({
  trip,
  canManage,
  fxOverrides,
  setFxOverrides,
  viewCurrency,
  setViewCurrency,
  fxConfigs,
  tripCurrency,
  storedRatesSummary,
  onSaved,
}: {
  trip: Trip;
  canManage: boolean;
  fxOverrides: Record<CurrencyCode, string>;
  setFxOverrides: React.Dispatch<React.SetStateAction<Record<CurrencyCode, string>>>;
  viewCurrency: CurrencyCode;
  setViewCurrency: (c: CurrencyCode) => void;
  fxConfigs: ReturnType<typeof determineFxFieldConfigs>;
  tripCurrency: CurrencyCode;
  storedRatesSummary: string[];
  onSaved: (trip: Trip) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fxMeta = formatFxMetaDate(trip.fx_rates_updated_at);
  const hasStoredFx = Boolean(trip.fx_rates && Object.keys(trip.fx_rates).length > 0);

  function handleOverrideChange(config: (typeof fxConfigs)[0], value: string) {
    setFxOverrides((prev) => ({ ...prev, [config.currency]: value }));
  }

  async function saveRates() {
    const storedState = buildFxRatesState(tripCurrency);
    const payloadRates = { ...storedState } as Record<CurrencyCode, string>;

    fxConfigs.forEach((config) => {
      const displayVal = fxOverrides[config.currency];
      if (!displayVal) return;
      const numeric = Number(displayVal);
      if (!Number.isFinite(numeric) || numeric <= 0) return;
      payloadRates[config.currency] = computeStoredFxValue(config, tripCurrency, numeric);
    });

    const errors = validateFxRates(tripCurrency, payloadRates, fxConfigs);
    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0] ?? "Enter valid exchange rates.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await api.patch(`/api/v1/trips/${trip.id}/`, {
        fx_rates: buildFxRatesPayload(tripCurrency, payloadRates, fxConfigs),
      });
      onSaved(res.data);
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(detail ?? "Couldn't save exchange rates.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TripDetailSection
      title="Currency & exchange rates"
      subtitle="Switch the dashboard currency or override trip rates for ad-hoc reporting. Stored trip rates remain unchanged until you save."
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="text-xs text-ink-500">
          {fxMeta ? (
            <span>
              Last saved {fxMeta}
              {trip.fx_rates_updated_by_name ? ` by ${trip.fx_rates_updated_by_name}` : ""}
            </span>
          ) : hasStoredFx ? (
            <span>Stored trip rates available — timestamp pending first update.</span>
          ) : (
            <span>No stored exchange rates yet.</span>
          )}
        </div>
        <div className="w-full md:w-44">
          <Select
            label="Display currency"
            value={viewCurrency}
            onChange={(e) => setViewCurrency(e.target.value as CurrencyCode)}
          >
            {SUPPORTED_FX_CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-3 text-sm font-medium text-ink-700">
          Exchange rates (1 unit = amount in {tripCurrency})
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fxConfigs.map((config) => {
            const storedDisplay = getStoredRateDisplay(config, tripCurrency, trip.fx_rates);
            return (
              <div key={config.currency} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink-800">
                    1 {config.inputCurrency} = {config.outputCurrency}
                  </span>
                  <span className="text-xs text-ink-500">
                    Stored: {storedDisplay || "—"}
                  </span>
                </div>
                <Field
                  type="number"
                  step="any"
                  value={fxOverrides[config.currency] ?? ""}
                  onChange={(e) => handleOverrideChange(config, e.target.value)}
                  placeholder="Enter rate"
                />
              </div>
            );
          })}
        </div>
      </div>

      {storedRatesSummary.length > 0 && (
        <div className="mt-4 rounded-lg border border-ink-100 bg-ink-50 px-4 py-3">
          <p className="text-xs font-medium text-ink-600">Stored trip rates</p>
          <ul className="mt-1 space-y-0.5 text-sm text-ink-700">
            {storedRatesSummary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-500">
            Adjust the rates above to simulate conversions, then save them as the trip default if finance agrees on the new rate.
          </p>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-error-600">{error}</p>}

      {canManage && (
        <div className="mt-4 flex justify-end">
          <Button loading={saving} onClick={() => void saveRates()}>
            Save exchange rates
          </Button>
        </div>
      )}
    </TripDetailSection>
  );
}
