/** FX rate helpers for trip quotation — ported from Thosmamis CreateTrip.tsx. */

export type CurrencyCode = "TZS" | "USD" | "ZMW";

export const SUPPORTED_FX_CURRENCIES: CurrencyCode[] = ["TZS", "USD", "ZMW"];

export type FxFieldConfig = {
  currency: CurrencyCode;
  inputCurrency: CurrencyCode;
  outputCurrency: CurrencyCode;
  isRequired: boolean;
};

export function determineFxFieldConfigs(tripCurrency: CurrencyCode): FxFieldConfig[] {
  return SUPPORTED_FX_CURRENCIES
    .filter((currency) => currency !== tripCurrency)
    .map((currency) => {
      let inputCurrency: CurrencyCode;
      let outputCurrency: CurrencyCode;
      let isRequired = false;

      if (tripCurrency === "USD") {
        inputCurrency = tripCurrency;
        outputCurrency = currency;
        if (currency === "TZS") isRequired = true;
      } else if (currency === "USD") {
        inputCurrency = "USD";
        outputCurrency = tripCurrency;
        isRequired = true;
      } else {
        inputCurrency = currency;
        outputCurrency = tripCurrency;
      }

      return { currency, inputCurrency, outputCurrency, isRequired };
    });
}

export function formatRateForDisplay(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  if (value >= 1) {
    const rounded = Number(value.toPrecision(6));
    return rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toString();
  }
  const fixed = value.toFixed(6);
  return fixed.replace(/\.?0+$/, "");
}

export function formatRateForStorage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return Number(value.toPrecision(10)).toString();
}

export function buildFxRatesState(
  baseCurrency: CurrencyCode,
  source?: Partial<Record<CurrencyCode, number | string | null>>,
  /** Workspace default (Settings → Exchange rate). Without one, the USD/TZS field is left blank. */
  defaultTzsPerUsd?: number | null,
): Record<CurrencyCode, string> {
  const fallback = defaultTzsPerUsd && defaultTzsPerUsd > 0 ? defaultTzsPerUsd : null;
  const fxRates: Record<CurrencyCode, string> = { TZS: "", USD: "", ZMW: "" };

  SUPPORTED_FX_CURRENCIES.forEach((currency) => {
    if (currency === baseCurrency) {
      fxRates[currency] = "1";
      return;
    }
    const raw = source?.[currency];
    if (raw === undefined || raw === null || raw === "") {
      fxRates[currency] = "";
    } else if (typeof raw === "number") {
      fxRates[currency] = raw.toString();
    } else {
      fxRates[currency] = raw;
    }
  });

  if (baseCurrency === "TZS") {
    const usdRate = Number(fxRates.USD);
    if (!Number.isFinite(usdRate) || usdRate <= 0 || usdRate === 1) {
      fxRates.USD = fallback ? formatRateForStorage(fallback) : "";
    }
  }
  if (baseCurrency === "USD") {
    const tzsStoredRate = Number(fxRates.TZS);
    if (!Number.isFinite(tzsStoredRate) || tzsStoredRate <= 0 || tzsStoredRate === 1) {
      fxRates.TZS = fallback ? formatRateForStorage(1 / fallback) : "";
    }
  }

  return fxRates;
}

export function getFxDisplayValue(
  config: FxFieldConfig,
  tripCurrency: CurrencyCode,
  fxRates: Record<CurrencyCode, string>,
): string {
  const raw = fxRates[config.currency];
  if (!raw) return "";
  const numeric = Number(raw);
  if (!Number.isFinite(numeric) || numeric <= 0) return "";

  if (config.inputCurrency === config.currency) return formatRateForDisplay(numeric);
  if (config.inputCurrency === tripCurrency) return formatRateForDisplay(1 / numeric);
  return formatRateForDisplay(numeric);
}

export function computeStoredFxValue(
  config: FxFieldConfig,
  tripCurrency: CurrencyCode,
  displayValue: number,
): string {
  if (!Number.isFinite(displayValue) || displayValue <= 0) return "";
  if (config.inputCurrency === config.currency) return formatRateForStorage(displayValue);
  if (config.inputCurrency === tripCurrency) return formatRateForStorage(1 / displayValue);
  return formatRateForStorage(displayValue);
}

export function buildFxRatesPayload(
  baseCurrency: CurrencyCode,
  fxRates: Record<CurrencyCode, string>,
  configs: FxFieldConfig[],
): Record<string, number> {
  const payload: Record<string, number> = { [baseCurrency]: 1 };

  configs.forEach((config) => {
    const value = fxRates[config.currency];
    if (!value) return;
    const numeric = parseFloat(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    payload[config.currency] = numeric;
  });

  return payload;
}

export function validateFxRates(
  tripCurrency: CurrencyCode,
  fxRates: Record<CurrencyCode, string>,
  configs: FxFieldConfig[],
): Record<CurrencyCode, string> {
  const errors: Partial<Record<CurrencyCode, string>> = {};

  configs.forEach((config) => {
    const rawValue = fxRates[config.currency];
    if (!rawValue) {
      if (config.isRequired) {
        errors[config.currency] = `Enter a valid rate for 1 ${config.inputCurrency} = ${config.outputCurrency}`;
      }
      return;
    }
    const numericValue = parseFloat(rawValue);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      errors[config.currency] = `Enter a valid rate for 1 ${config.inputCurrency} = ${config.outputCurrency}`;
    }
  });

  return errors as Record<CurrencyCode, string>;
}

export function formatFxRatesSummary(
  tripCurrency: CurrencyCode,
  fxRates: Record<string, number | string> | null | undefined,
  configs: FxFieldConfig[],
): string[] {
  if (!fxRates) return [];
  const state = buildFxRatesState(tripCurrency, fxRates as Partial<Record<CurrencyCode, number | string>>);
  return configs.map((config) => {
    const display = getFxDisplayValue(config, tripCurrency, state);
    if (!display) return "";
    return `1 ${config.inputCurrency} = ${display} ${config.outputCurrency}`;
  }).filter(Boolean);
}
