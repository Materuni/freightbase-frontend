"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  formatAmountForDisplay,
  parseAmountFromDisplay,
  getAmountPlaceholder,
  validateFormattedAmount,
  formatAmountForAPI,
} from "@/lib/amountFormatting";
import {
  buildFxRatesPayload,
  buildFxRatesState,
  computeStoredFxValue,
  determineFxFieldConfigs,
  formatFxRatesSummary,
  formatRateForDisplay,
  getFxDisplayValue,
  validateFxRates,
  type CurrencyCode,
  type FxFieldConfig,
} from "@/lib/fxRates";
import { Button, Field, TextArea, Select, Card } from "@/components/primitives";
import { SearchableSelect } from "@/components/SearchableSelect";
import { DestinationSelect } from "@/components/DestinationSelect";
import { IconTruck, IconUsers } from "@/components/icons";
import type { DraftAssignment } from "./types";
import { cargoTypeLabel, containerTypeLabel, directionLabel, formatDate, quotationModeLabel, truckUnitLabel } from "./formatters";
import { money } from "./money";

const CURRENCIES = [
  { value: "TZS", label: "TZS — Tanzanian Shilling" },
  { value: "USD", label: "USD — US Dollar" },
  { value: "ZMW", label: "ZMW — Zambian Kwacha" },
];

const CONTAINER_TYPES = [
  { value: "20ft", label: "20ft" },
  { value: "40ft", label: "40ft" },
  { value: "20ft_hc", label: "20ft High Cube" },
  { value: "40ft_hc", label: "40ft High Cube" },
];

const STEPS = [
  { key: 1, label: "Trip information" },
  { key: 2, label: "Truck assignment" },
  { key: 3, label: "Review & submit" },
] as const;

function emptyAssignment(): DraftAssignment {
  return {
    vehicle: "",
    vehicleLabel: "",
    vehiclePlate: "",
    trailer: "",
    trailerLabel: "",
    trailerPlate: "",
    driver: "",
    driverLabel: "",
    quotation_amount: "",
    displayAmount: "",
    cargo_type: "loose",
    cargo_weight: "",
    rate_per_tonne: "",
    displayRate: "",
    cargo_description: "",
    container_type: "",
    container_number: "",
    special_instructions: "",
  };
}

function formatRateInput(raw: string, currency: string) {
  if (currency === "TZS") {
    const clean = parseAmountFromDisplay(raw);
    return { clean, display: formatAmountForDisplay(clean, currency) };
  }
  const clean = raw.replace(/[^\d.]/g, "");
  return { clean, display: clean };
}

function looseQuotationFromWeightRate(weight: string, rate: string, currency: string): { amount: string; display: string } | null {
  const w = parseFloat(weight);
  const r = parseFloat(rate);
  if (!Number.isFinite(w) || !Number.isFinite(r) || w <= 0 || r <= 0) return null;
  const calculated = w * r;
  const amount = calculated.toString();
  const display = currency === "TZS"
    ? formatAmountForDisplay(amount, currency)
    : calculated.toFixed(2);
  return { amount, display };
}

/** Three-step wizard aligned with Thosmamis CreateTrip.tsx field order and layout. */
export function CreateTripForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [client, setClient] = useState("");
  const [clientLabel, setClientLabel] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [direction, setDirection] = useState<"go" | "return">("go");
  const [departureDate, setDepartureDate] = useState("");
  const [expectedReturnDate, setExpectedReturnDate] = useState("");
  const [description, setDescription] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const [currency, setCurrency] = useState<CurrencyCode>("TZS");
  const [quotationMode, setQuotationMode] = useState<"manual" | "auto">("manual");
  const [totalQuotation, setTotalQuotation] = useState("");
  const [displayTotalQuotation, setDisplayTotalQuotation] = useState("");
  const [advancePercentage, setAdvancePercentage] = useState("");
  const [fxRates, setFxRates] = useState<Record<CurrencyCode, string>>(() => buildFxRatesState("TZS"));
  const [assignments, setAssignments] = useState<DraftAssignment[]>([emptyAssignment()]);

  const fxFieldConfigs = useMemo(() => determineFxFieldConfigs(currency), [currency]);
  const fxRateSummary = useMemo(
    () => formatFxRatesSummary(currency, buildFxRatesPayload(currency, fxRates, fxFieldConfigs), fxFieldConfigs),
    [currency, fxRates, fxFieldConfigs],
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function perTruckAutoAmount(totalDisplay: string, truckCount: number): string {
    if (!totalDisplay || truckCount === 0) return "";
    const total = formatAmountForAPI(totalDisplay);
    if (!total) return "";
    return formatAmountForDisplay((total / truckCount).toString(), currency);
  }

  function applyAutoQuotation(rows: DraftAssignment[], totalDisplay: string): DraftAssignment[] {
    const perTruckDisplay = perTruckAutoAmount(totalDisplay, rows.length);
    if (!perTruckDisplay) return rows;
    const apiAmount = formatAmountForAPI(perTruckDisplay).toString();
    return rows.map((r) => ({ ...r, displayAmount: perTruckDisplay, quotation_amount: apiAmount }));
  }

  function handleCurrencyChange(next: string) {
    const nextCurrency = next as CurrencyCode;
    setCurrency(nextCurrency);
    setFxRates(buildFxRatesState(nextCurrency, fxRates));
    setDisplayTotalQuotation(totalQuotation ? formatAmountForDisplay(totalQuotation, nextCurrency) : "");
    setAssignments((rows) => {
      let updated = rows.map((r) => ({
        ...r,
        displayAmount: r.quotation_amount ? formatAmountForDisplay(r.quotation_amount, nextCurrency) : "",
        displayRate: r.rate_per_tonne ? formatAmountForDisplay(r.rate_per_tonne, nextCurrency) : "",
      }));
      if (quotationMode === "auto" && displayTotalQuotation) {
        updated = applyAutoQuotation(updated, formatAmountForDisplay(totalQuotation, nextCurrency));
      }
      return updated;
    });
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(prev)) {
        if (key.startsWith("fx_rate_")) delete next[key];
      }
      return next;
    });
  }

  function handleFxRateChange(config: FxFieldConfig, rawValue: string) {
    const normalized = rawValue.trim();
    setFxRates((prev) => {
      const nextFxRates = { ...prev, [currency]: "1" };
      if (!normalized) {
        nextFxRates[config.currency] = "";
      } else {
        const numeric = Number(normalized);
        if (Number.isFinite(numeric) && numeric > 0) {
          nextFxRates[config.currency] = computeStoredFxValue(config, currency, numeric);
        }
      }
      return nextFxRates;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`fx_rate_${config.currency}`];
      return next;
    });
  }

  function handleQuotationModeChange(mode: "manual" | "auto") {
    setQuotationMode(mode);
    if (mode === "auto") {
      setAssignments((rows) => applyAutoQuotation(
        rows.map((r) => ({ ...r, quotation_amount: "", displayAmount: "" })),
        displayTotalQuotation,
      ));
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.total_quotation;
      return next;
    });
  }

  function handleTotalQuotationChange(raw: string) {
    const clean = parseAmountFromDisplay(raw);
    const display = formatAmountForDisplay(clean, currency);
    setTotalQuotation(clean);
    setDisplayTotalQuotation(display);
    if (quotationMode === "auto") {
      setAssignments((rows) => applyAutoQuotation(rows, display));
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.total_quotation;
      return next;
    });
  }

  function updateAssignment(index: number, patch: Partial<DraftAssignment>) {
    setAssignments((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(prev)) {
        if (key.startsWith(`assignment_${index}_`)) delete next[key];
      }
      delete next.assignments;
      return next;
    });
  }

  function updateAssignmentField(index: number, field: keyof DraftAssignment, value: string) {
    setAssignments((rows) => {
      const row = rows[index];
      if (!row) return rows;

      let patch: Partial<DraftAssignment> = { [field]: value } as Partial<DraftAssignment>;

      if (field === "cargo_type" && value === "container") {
        patch = { ...patch, cargo_weight: "", rate_per_tonne: "", displayRate: "" };
      }

      if (field === "displayAmount") {
        const clean = parseAmountFromDisplay(value);
        patch = { displayAmount: formatAmountForDisplay(clean, currency), quotation_amount: clean };
      }

      if (field === "displayRate") {
        const { clean, display } = formatRateInput(value, currency);
        patch = { displayRate: display, rate_per_tonne: clean };
      }

      let updated = rows.map((r, i) => (i === index ? { ...r, ...patch } : r));
      const nextRow = updated[index];

      if (
        quotationMode === "manual"
        && nextRow.cargo_type === "loose"
        && (field === "cargo_weight" || field === "rate_per_tonne" || field === "displayRate" || field === "cargo_type")
      ) {
        const calc = looseQuotationFromWeightRate(nextRow.cargo_weight, nextRow.rate_per_tonne, currency);
        if (calc) {
          updated = updated.map((r, i) => (
            i === index ? { ...r, quotation_amount: calc.amount, displayAmount: calc.display } : r
          ));
        }
      }

      return updated;
    });

    setErrors((prev) => {
      const next = { ...prev };
      delete next[`assignment_${index}_${field}`];
      delete next.assignments;
      return next;
    });
  }

  function addTruck() {
    setAssignments((rows) => {
      const next = [...rows, emptyAssignment()];
      return quotationMode === "auto" && displayTotalQuotation
        ? applyAutoQuotation(next, displayTotalQuotation)
        : next;
    });
  }

  function removeTruck(index: number) {
    setAssignments((rows) => {
      const next = rows.filter((_, i) => i !== index);
      return quotationMode === "auto" && displayTotalQuotation
        ? applyAutoQuotation(next, displayTotalQuotation)
        : next;
    });
  }

  function validateStep1() {
    const e: Record<string, string> = {};
    if (!client) e.client = "Select a client.";
    if (!destination.trim()) e.destination = "Select or enter a destination.";
    if (!departureDate) e.departure_date = "Departure date is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function validateStep2() {
    const e: Record<string, string> = {};
    const activeRows = assignments.filter((a) => a.vehicle || a.driver || a.quotation_amount || a.cargo_description);
    if (activeRows.length === 0) e.assignments = "Add at least one truck assignment.";

    if (quotationMode === "auto") {
      const tv = validateFormattedAmount(displayTotalQuotation, currency);
      if (!tv.isValid) e.total_quotation = tv.error ?? "Enter a valid total quotation.";
    }

    if (advancePercentage.trim()) {
      const pct = parseFloat(advancePercentage);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        e.advance_payment_percentage = "Advance percentage must be between 0 and 100.";
      }
    }

    const fxErrors = validateFxRates(currency, fxRates, fxFieldConfigs);
    for (const [code, message] of Object.entries(fxErrors)) {
      if (message) e[`fx_rate_${code}`] = message;
    }

    assignments.forEach((a, i) => {
      const hasAny = a.vehicle || a.driver || a.quotation_amount || a.cargo_description;
      if (!hasAny) return;
      if (!a.vehicle) e[`assignment_${i}_vehicle`] = "Select a vehicle.";
      if (!a.driver) e[`assignment_${i}_driver`] = "Select a driver.";
      if (!a.cargo_description.trim()) e[`assignment_${i}_cargo_description`] = "Cargo description is required.";
      if (a.cargo_type === "loose" && quotationMode === "manual") {
        const w = parseFloat(a.cargo_weight);
        if (!Number.isFinite(w) || w <= 0) e[`assignment_${i}_cargo_weight`] = "Cargo weight is required.";
        const r = parseFloat(a.rate_per_tonne);
        if (!Number.isFinite(r) || r <= 0) e[`assignment_${i}_rate_per_tonne`] = "Rate per tonne is required.";
      }
      const v = validateFormattedAmount(a.displayAmount, currency);
      if (!v.isValid) e[`assignment_${i}_amount`] = v.error ?? "Enter a valid quotation.";
    });

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function nextStep() {
    setBanner(null);
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((s) => Math.min(3, s + 1));
  }

  async function submit() {
    if (!validateStep1() || !validateStep2()) {
      setStep(validateStep1() ? 2 : 1);
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const rows = assignments.filter((a) => a.vehicle && a.driver);
      const totalFromTrucks = rows.reduce((sum, r) => sum + (formatAmountForAPI(r.displayAmount) || 0), 0);
      const tripQuotation = quotationMode === "auto"
        ? formatAmountForAPI(displayTotalQuotation)
        : totalFromTrucks;

      const payload: Record<string, unknown> = {
        client,
        origin: origin.trim(),
        destination: destination.trim(),
        direction,
        departure_date: departureDate,
        currency,
        quotation_mode: quotationMode,
        quotation_amount: tripQuotation,
      };
      if (quotationMode === "auto") payload.total_quotation = tripQuotation;
      if (expectedReturnDate) payload.expected_return_date = expectedReturnDate;
      if (description.trim()) payload.description = description.trim();
      if (specialInstructions.trim()) payload.special_instructions = specialInstructions.trim();
      if (advancePercentage.trim()) payload.advance_payment_percentage = parseFloat(advancePercentage);
      payload.fx_rates = buildFxRatesPayload(currency, fxRates, fxFieldConfigs);

      const { data: trip } = await api.post("/api/v1/trips/", payload);

      for (const row of rows) {
        const assignmentPayload: Record<string, unknown> = {
          trip: trip.id,
          vehicle: row.vehicle,
          driver: row.driver,
          quotation_amount: formatAmountForAPI(row.displayAmount),
          cargo_type: row.cargo_type,
          cargo_description: row.cargo_description.trim(),
        };
        if (row.trailer) assignmentPayload.trailer = row.trailer;
        if (row.cargo_type === "loose" && row.cargo_weight) {
          assignmentPayload.cargo_weight = parseFloat(row.cargo_weight);
        }
        if (row.cargo_type === "loose" && row.rate_per_tonne) {
          assignmentPayload.rate_per_tonne = formatAmountForAPI(row.displayRate || row.rate_per_tonne);
        }
        if (row.cargo_type === "container") {
          if (row.container_type) assignmentPayload.container_type = row.container_type;
          if (row.container_number.trim()) assignmentPayload.container_number = row.container_number.trim();
        }
        if (row.special_instructions.trim()) {
          assignmentPayload.special_instructions = row.special_instructions.trim();
        }
        await api.post("/api/v1/truck-assignments/", assignmentPayload);
      }

      router.push(`/trips/${trip.id}`);
    } catch (err: any) {
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(d)) {
          fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        }
        setErrors(fieldErrors);
        setBanner("Couldn't create the trip — check the highlighted fields.");
        setStep(1);
      } else {
        setBanner("Couldn't create the trip. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  const activeAssignments = assignments.filter((a) => a.vehicle && a.driver);
  const totalQuotationDisplay = quotationMode === "auto"
    ? formatAmountForAPI(displayTotalQuotation)
    : activeAssignments.reduce((sum, a) => sum + (formatAmountForAPI(a.displayAmount) || 0), 0);
  const departureYear = departureDate ? new Date(departureDate).getFullYear() : "—";
  const looseAutoCalc = (row: DraftAssignment) => (
    quotationMode === "manual"
    && row.cargo_type === "loose"
    && row.cargo_weight
    && row.rate_per_tonne
  );

  return (
    <Card className="w-full overflow-hidden">
      <div className="border-b border-ink-100 px-6 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                step === s.key ? "bg-brand-600 text-white" : step > s.key ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-500"
              }`}>{s.key}</span>
              <span className={`text-sm font-medium ${step === s.key ? "text-ink-900" : "text-ink-500"}`}>{s.label}</span>
              {i < STEPS.length - 1 && <span className="mx-1 text-ink-300">→</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-6 p-6">
        {step === 1 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-ink-900">Trip information</h2>
              <p className="text-sm text-ink-500">Enter the basic information about the trip. The trip reference is assigned automatically when you submit.</p>
            </div>

            <SearchableSelect
              label="Client *"
              placeholder="Select a client…"
              value={client}
              onChange={(v, opt) => { setClient(v); setClientLabel(opt?.label ?? ""); }}
              endpoint="/api/v1/clients/"
              minSearchLength={1}
              mapItem={(c: any) => ({ value: c.id, label: c.name, description: c.email ?? undefined })}
              error={errors.client}
            />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <DestinationSelect
                label="Point of loading / origin"
                value={origin}
                onChange={setOrigin}
                placeholder="Select or type to add origin…"
                hint="Pick from the shared locations catalog or add a new one."
              />
              <DestinationSelect
                label="Destination"
                required
                value={destination}
                onChange={setDestination}
                placeholder="Select or type to add destination…"
                error={errors.destination}
                hint="Same catalog as origin — keeps route stats consistent."
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-ink-600">Trip direction</span>
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="direction" checked={direction === "go"} onChange={() => setDirection("go")}
                    className="h-4 w-4 border-ink-300 text-brand-600 focus:ring-brand-500/30" />
                  <span className="text-sm font-medium text-ink-800">Go</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="direction" checked={direction === "return"} onChange={() => setDirection("return")}
                    className="h-4 w-4 border-ink-300 text-brand-600 focus:ring-brand-500/30" />
                  <span className="text-sm font-medium text-ink-800">Return</span>
                </label>
              </div>
              <p className="mt-1 text-xs text-ink-400">Outbound (Go) or return leg (Return) for organization.</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field label="Departure date *" type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} error={errors.departure_date} />
              <Field label="Expected return date" type="date" value={expectedReturnDate} onChange={(e) => setExpectedReturnDate(e.target.value)} />
            </div>

            <TextArea label="Trip description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
              placeholder="Enter a general description of the trip (optional)" />
            <TextArea label="Special instructions" value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} rows={3}
              placeholder="Enter any special instructions for all trucks on this trip (optional)" />
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-ink-900">Truck assignment</h2>
              <p className="text-sm text-ink-500">Configure quotation mode and currency, then assign trucks with cargo details.</p>
            </div>

            <Card className="border border-ink-100 p-5">
              <h3 className="mb-4 text-base font-semibold text-ink-900">Quotation configuration</h3>
              <div className="space-y-5">
                <Select label="Quotation currency *" value={currency} onChange={(e) => handleCurrencyChange(e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>

                <div>
                  <span className="mb-2 block text-sm font-medium text-ink-600">Exchange rates *</span>
                  <p className="mb-3 text-xs text-ink-400">
                    Provide the current rate for each conversion shown. Example: if 1 USD equals 2,700 TZS,
                    type <span className="font-semibold text-ink-600">2700</span> in the &quot;1 USD = TZS&quot; field.
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {fxFieldConfigs.map((config) => {
                      const displayValue = getFxDisplayValue(config, currency, fxRates);
                      const storedRaw = fxRates[config.currency];
                      const storedNumeric = storedRaw ? Number(storedRaw) : NaN;
                      const storedDisplay = Number.isFinite(storedNumeric) && storedNumeric > 0
                        ? formatRateForDisplay(storedNumeric)
                        : "";
                      return (
                        <div key={`${config.currency}-${config.inputCurrency}`}>
                          <Field
                            label={`1 ${config.inputCurrency} = ${config.outputCurrency}${config.isRequired ? " *" : ""}`}
                            type="number"
                            min={0}
                            step={0.0001}
                            value={displayValue}
                            onChange={(e) => handleFxRateChange(config, e.target.value)}
                            placeholder="Enter rate"
                            error={errors[`fx_rate_${config.currency}`]}
                          />
                          {storedDisplay && (
                            <p className="mt-1 text-xs text-ink-400">
                              Stored as 1 {config.currency} = {storedDisplay} {currency}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-sm font-medium text-ink-600">Quotation mode *</span>
                  <div className="flex flex-wrap gap-6">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input type="radio" name="quotationMode" checked={quotationMode === "manual"}
                        onChange={() => handleQuotationModeChange("manual")}
                        className="h-4 w-4 border-ink-300 text-brand-600 focus:ring-brand-500/30" />
                      <span className="text-sm font-medium text-ink-800">Manual</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input type="radio" name="quotationMode" checked={quotationMode === "auto"}
                        onChange={() => handleQuotationModeChange("auto")}
                        className="h-4 w-4 border-ink-300 text-brand-600 focus:ring-brand-500/30" />
                      <span className="text-sm font-medium text-ink-800">Auto</span>
                    </label>
                  </div>
                  <p className="mt-1 text-xs text-ink-400">
                    {quotationMode === "manual"
                      ? "Enter quotation per truck. For loose cargo, weight × rate auto-calculates the amount."
                      : "Enter a total quotation — it will be split equally across all trucks."}
                  </p>
                </div>

                {quotationMode === "auto" && (
                  <div>
                    <Field
                      label={`Total quotation (${currency}) *`}
                      type="text"
                      inputMode="decimal"
                      value={displayTotalQuotation}
                      onChange={(e) => handleTotalQuotationChange(e.target.value)}
                      placeholder={getAmountPlaceholder(currency)}
                      error={errors.total_quotation}
                    />
                    {assignments.length > 0 && displayTotalQuotation && (
                      <p className="mt-1 text-xs text-brand-700">
                        Each truck will receive: {currency} {perTruckAutoAmount(displayTotalQuotation, assignments.length)}
                      </p>
                    )}
                  </div>
                )}

                <Field
                  label="Advance payment percentage"
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={advancePercentage}
                  onChange={(e) => setAdvancePercentage(e.target.value)}
                  placeholder="e.g. 30"
                  hint="Optional — percentage of total quotation paid in advance (0–100)."
                  error={errors.advance_payment_percentage}
                />
              </div>
            </Card>

            {errors.assignments && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{errors.assignments}</p>}

            <div className="space-y-4">
              {assignments.map((row, i) => (
                <Card key={i} className="border border-ink-100 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink-800">Truck {i + 1}</span>
                    {assignments.length > 1 && (
                      <button type="button" onClick={() => removeTruck(i)}
                        className="text-xs font-semibold text-error-600 hover:underline">Remove</button>
                    )}
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <SearchableSelect
                        label="Horse / tractor *"
                        placeholder="Search available horses…"
                        value={row.vehicle}
                        onChange={(v, opt) => updateAssignment(i, {
                          vehicle: v,
                          vehicleLabel: opt?.label ?? "",
                          vehiclePlate: opt?.description?.replace("Plate ", "") ?? opt?.label ?? "",
                        })}
                        endpoint="/api/v1/vehicles/available/"
                        params={{ vehicle_type: "truck,fuso" }}
                        mapItem={(v: any) => ({
                          value: v.id,
                          label: v.name ?? v.plate_number,
                          description: v.plate_number ? `Plate ${v.plate_number}` : undefined,
                        })}
                        error={errors[`assignment_${i}_vehicle`]}
                      />
                      <SearchableSelect
                        label="Trailer (optional)"
                        placeholder="Search available trailers…"
                        value={row.trailer}
                        onChange={(v, opt) => updateAssignment(i, {
                          trailer: v,
                          trailerLabel: opt?.label ?? "",
                          trailerPlate: opt?.description?.replace("Plate ", "") ?? opt?.label ?? "",
                        })}
                        endpoint="/api/v1/vehicles/available/"
                        params={{ vehicle_type: "trailer" }}
                        mapItem={(v: any) => ({
                          value: v.id,
                          label: v.name ?? v.plate_number,
                          description: v.plate_number ? `Plate ${v.plate_number}` : undefined,
                        })}
                        hint="Optional — pair a trailer with the horse to form the truck unit."
                      />
                      <SearchableSelect
                        label="Driver *"
                        placeholder="Search available drivers…"
                        value={row.driver}
                        onChange={(v, opt) => updateAssignment(i, { driver: v, driverLabel: opt?.label ?? "" })}
                        endpoint="/api/v1/drivers/available/"
                        mapItem={(d: any) => ({
                          value: d.id,
                          label: d.full_name,
                          description: d.phone ?? undefined,
                        })}
                        error={errors[`assignment_${i}_driver`]}
                      />
                    </div>

                    {(row.vehicle || row.trailer) && (
                      <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
                        Truck unit: <span className="font-semibold">{truckUnitLabel(row)}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Select
                        label="Cargo type *"
                        value={row.cargo_type}
                        onChange={(e) => updateAssignmentField(i, "cargo_type", e.target.value)}
                      >
                        <option value="loose">Loose cargo</option>
                        <option value="container">Container</option>
                      </Select>

                      {row.cargo_type === "container" && (
                        <>
                          <Select
                            label="Container type"
                            value={row.container_type}
                            onChange={(e) => updateAssignmentField(i, "container_type", e.target.value)}
                          >
                            <option value="">Select type…</option>
                            {CONTAINER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </Select>
                          <Field
                            label="Container number"
                            value={row.container_number}
                            onChange={(e) => updateAssignmentField(i, "container_number", e.target.value)}
                            placeholder="e.g. MSCU1234567"
                          />
                        </>
                      )}

                      {row.cargo_type === "loose" && (
                        <>
                          <Field
                            label={`Cargo weight (tonnes)${quotationMode === "manual" ? " *" : ""}`}
                            type="number"
                            min={0}
                            step={0.001}
                            value={row.cargo_weight}
                            onChange={(e) => updateAssignmentField(i, "cargo_weight", e.target.value)}
                            placeholder="Enter weight in tonnes"
                            error={errors[`assignment_${i}_cargo_weight`]}
                          />
                          {quotationMode === "manual" && (
                            <Field
                              label="Rate per tonne *"
                              type="text"
                              inputMode="decimal"
                              value={row.displayRate}
                              onChange={(e) => updateAssignmentField(i, "displayRate", e.target.value)}
                              placeholder={getAmountPlaceholder(currency)}
                              error={errors[`assignment_${i}_rate_per_tonne`]}
                            />
                          )}
                        </>
                      )}
                    </div>

                    <TextArea
                      label="Cargo description *"
                      value={row.cargo_description}
                      onChange={(e) => updateAssignmentField(i, "cargo_description", e.target.value)}
                      rows={2}
                      placeholder="Describe the cargo being transported"
                      error={errors[`assignment_${i}_cargo_description`]}
                    />

                    <Field
                      label={`Quotation amount (${currency}) *`}
                      type="text"
                      inputMode="decimal"
                      value={row.displayAmount}
                      onChange={(e) => updateAssignmentField(i, "displayAmount", e.target.value)}
                      placeholder={getAmountPlaceholder(currency)}
                      error={errors[`assignment_${i}_amount`]}
                      readOnly={quotationMode === "auto" || !!looseAutoCalc(row)}
                      hint={
                        quotationMode === "auto"
                          ? "Auto-calculated from total quotation."
                          : looseAutoCalc(row)
                            ? "Auto-calculated from weight × rate."
                            : undefined
                      }
                    />

                    <TextArea
                      label="Special instructions (this truck)"
                      value={row.special_instructions}
                      onChange={(e) => updateAssignmentField(i, "special_instructions", e.target.value)}
                      rows={2}
                      placeholder="Any special instructions for this truck (optional)"
                    />
                  </div>
                </Card>
              ))}
            </div>

            <Button type="button" variant="ghost" onClick={addTruck}>+ Add truck</Button>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-ink-900">Review & submit</h2>
              <p className="text-sm text-ink-500">Review all trip details carefully before submitting.</p>
            </div>

            <Card className="border border-ink-100 p-5">
              <h3 className="mb-4 text-base font-semibold text-ink-900">Trip information</h3>
              <dl className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                <div>
                  <dt className="text-ink-500">Trip reference</dt>
                  <dd className="font-medium text-ink-900">Auto-generated on submit (TR{departureYear}###)</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Client</dt>
                  <dd className="font-medium text-ink-900">{clientLabel || "—"}</dd>
                </div>
                {origin && (
                  <div>
                    <dt className="text-ink-500">Origin / point of loading</dt>
                    <dd className="font-medium text-ink-900">{origin}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-ink-500">Destination</dt>
                  <dd className="font-medium text-ink-900">{destination || "—"}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Trip direction</dt>
                  <dd className="font-medium text-ink-900">{directionLabel(direction)}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Departure date</dt>
                  <dd className="font-medium text-ink-900">{formatDate(departureDate)}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Expected return date</dt>
                  <dd className="font-medium text-ink-900">{formatDate(expectedReturnDate)}</dd>
                </div>
              </dl>
              {(description || specialInstructions) && (
                <div className="mt-4 space-y-3 border-t border-ink-100 pt-4">
                  {description && (
                    <div>
                      <dt className="text-xs text-ink-500">Description</dt>
                      <dd className="mt-1 text-sm text-ink-700">{description}</dd>
                    </div>
                  )}
                  {specialInstructions && (
                    <div>
                      <dt className="text-xs text-ink-500">Special instructions</dt>
                      <dd className="mt-1 text-sm text-ink-700">{specialInstructions}</dd>
                    </div>
                  )}
                </div>
              )}
            </Card>

            <Card className="border border-ink-100 p-5">
              <h3 className="mb-4 text-base font-semibold text-ink-900">Quotation summary</h3>
              <dl className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                <div>
                  <dt className="text-ink-500">Quotation mode</dt>
                  <dd className="font-medium text-ink-900">{quotationModeLabel(quotationMode)}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Quotation currency</dt>
                  <dd className="font-medium text-ink-900">{currency}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Number of trucks</dt>
                  <dd className="font-medium text-ink-900">{activeAssignments.length}</dd>
                </div>
                {advancePercentage && (
                  <div>
                    <dt className="text-ink-500">Advance payment</dt>
                    <dd className="font-medium text-ink-900">{advancePercentage}%</dd>
                  </div>
                )}
                {fxRateSummary.length > 0 && (
                  <div className="md:col-span-2">
                    <dt className="text-ink-500">Exchange rates</dt>
                    <dd className="mt-1 space-y-0.5 font-medium text-ink-900">
                      {fxRateSummary.map((line) => <div key={line}>{line}</div>)}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-ink-500">Total trip amount</dt>
                  <dd className="font-semibold text-brand-700">{money(totalQuotationDisplay, currency)}</dd>
                </div>
              </dl>
            </Card>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-ink-800">Truck assignments ({activeAssignments.length})</h3>
              {activeAssignments.map((a, i) => (
                <div key={i} className="rounded-xl border border-ink-100 px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium text-ink-800">
                      <IconTruck className="h-4 w-4 text-brand-500" /> {truckUnitLabel(a)}
                    </span>
                    <span className="flex items-center gap-2 text-ink-600">
                      <IconUsers className="h-4 w-4" /> {a.driverLabel}
                    </span>
                    <span className="font-semibold text-ink-900">{money(a.quotation_amount, currency)}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-ink-500 md:grid-cols-2">
                    <span>Cargo: {cargoTypeLabel(a.cargo_type)}</span>
                    {a.cargo_type === "loose" && a.cargo_weight && (
                      <span>Weight: {a.cargo_weight} t{a.rate_per_tonne ? ` @ ${money(a.rate_per_tonne, currency)}/t` : ""}</span>
                    )}
                    {a.cargo_type === "container" && a.container_type && (
                      <span>Container: {containerTypeLabel(a.container_type)}{a.container_number ? ` (${a.container_number})` : ""}</span>
                    )}
                    {a.cargo_description && <span className="md:col-span-2">{a.cargo_description}</span>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {banner && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}

        <div className="flex justify-between gap-3 border-t border-ink-100 pt-6">
          <div>
            {step > 1 ? (
              <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>Back</Button>
            ) : (
              <Link href="/trips"><Button type="button" variant="ghost">Cancel</Button></Link>
            )}
          </div>
          <div className="flex gap-3">
            {step < 3 ? (
              <Button type="button" onClick={nextStep}>Continue</Button>
            ) : (
              <Button type="button" loading={saving} onClick={submit}>Create trip</Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
