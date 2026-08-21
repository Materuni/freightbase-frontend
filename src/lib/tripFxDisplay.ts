/** FX display helpers for trip finance dashboard — ported from Thosmamis TripFinanceDetails. */

import {
  type CurrencyCode,
  type FxFieldConfig,
  SUPPORTED_FX_CURRENCIES,
  buildFxRatesState,
  computeStoredFxValue,
  formatRateForDisplay,
} from "./fxRates";

export type { CurrencyCode };

export function convertAmountToView(
  amount: number,
  sourceCurrency: CurrencyCode,
  viewCurrency: CurrencyCode,
  tripCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): number {
  if (!Number.isFinite(amount)) return NaN;
  if (sourceCurrency === viewCurrency) return amount;

  let amountInTripCurrency = amount;
  if (sourceCurrency !== tripCurrency) {
    const rate = rates[sourceCurrency];
    if (!Number.isFinite(rate) || rate <= 0) return NaN;
    amountInTripCurrency = amount * rate;
  }

  if (viewCurrency === tripCurrency) return amountInTripCurrency;

  const baseRate = rates[viewCurrency];
  if (!Number.isFinite(baseRate) || baseRate <= 0) return NaN;
  return amountInTripCurrency / baseRate;
}

export function buildEffectiveFxRates(
  tripCurrency: CurrencyCode,
  storedRates: Record<string, number | string> | null | undefined,
  overrideDisplay: Record<CurrencyCode, string>,
  configs: FxFieldConfig[],
): Record<CurrencyCode, number> {
  const stored = buildFxRatesState(tripCurrency, storedRates as Partial<Record<CurrencyCode, number | string>>);
  const map = {} as Record<CurrencyCode, number>;

  SUPPORTED_FX_CURRENCIES.forEach((currency) => {
    map[currency] = currency === tripCurrency ? 1 : NaN;
  });

  configs.forEach((config) => {
    const overrideRaw = overrideDisplay[config.currency];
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
    const raw = stored[config.currency];
    const numeric = Number(raw);
    map[config.currency] = Number.isFinite(numeric) && numeric > 0 ? numeric : NaN;
  });

  return map;
}

export function buildFxOverrideDisplayState(
  tripCurrency: CurrencyCode,
  rawRates: Record<string, number | string> | null | undefined,
  configs: FxFieldConfig[],
): Record<CurrencyCode, string> {
  const state = {} as Record<CurrencyCode, string>;
  const stored = buildFxRatesState(tripCurrency, rawRates as Partial<Record<CurrencyCode, number | string>>);

  configs.forEach((config) => {
    const raw = stored[config.currency];
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      state[config.currency] = "";
      return;
    }
    if (config.inputCurrency === tripCurrency) {
      state[config.currency] = formatRateForDisplay(1 / numeric);
    } else if (config.inputCurrency === config.currency) {
      state[config.currency] = formatRateForDisplay(numeric);
    } else {
      state[config.currency] = formatRateForDisplay(numeric);
    }
  });

  return state;
}

export function getStoredRateDisplay(
  config: FxFieldConfig,
  tripCurrency: CurrencyCode,
  rawRates: Record<string, number | string> | null | undefined,
): string {
  const raw = rawRates?.[config.currency];
  const numeric = Number(raw);
  if (!Number.isFinite(numeric) || numeric <= 0) return "";
  if (config.inputCurrency === tripCurrency) return formatRateForDisplay(1 / numeric);
  if (config.inputCurrency === config.currency) return formatRateForDisplay(numeric);
  return formatRateForDisplay(numeric);
}

export function formatCurrencyDisplay(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) return "—";
  const decimals = currency === "USD" ? 2 : 0;
  return `${currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatDualAmount(
  nativeAmount: number,
  nativeCurrency: string,
  convertedAmount: number,
  viewCurrency: string,
): string {
  const native = formatCurrencyDisplay(nativeAmount, nativeCurrency);
  if (nativeCurrency === viewCurrency || !Number.isFinite(convertedAmount)) return native;
  return `${native} (${formatCurrencyDisplay(convertedAmount, viewCurrency)})`;
}

export function parseNumericValue(value: number | string | null | undefined): number {
  if (value == null || value === "") return NaN;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}
