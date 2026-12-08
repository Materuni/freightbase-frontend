"use client";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { useDefaultExchangeRate } from "@/lib/exchangeRate";
import { Button, Card, Field, Radio, Select, TextArea } from "@/components/primitives";
import { SearchableSelect, type SearchableOption } from "@/components/SearchableSelect";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { DestinationSelect } from "@/components/DestinationSelect";
import { IconTruck, IconUsers } from "@/components/icons";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { FormSection, StickyActionBar } from "@/components/application";
import type { DraftAssignment } from "./types";
import { formatClientName } from "@/lib/textFormatting";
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
  { key: 1, label: "Trip information", description: "Route and schedule" },
  { key: 2, label: "Truck assignment", description: "Fleet, cargo and rates" },
  { key: 3, label: "Review & submit", description: "Confirm everything" },
] as const;

const TRIP_DRAFT_KEY = "shehena:create-trip-draft:v1";

function newAssignmentId() {
  return `truck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function emptyAssignment(tempId = newAssignmentId()): DraftAssignment {
  return {
    tempId,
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

function truckQuotationCaption(mode: "manual" | "auto", truckCount: number): string {
  if (mode === "auto" && truckCount > 1) return "Per-truck share";
  if (mode === "auto") return "Trip quotation";
  return "Quotation";
}

function amountNumber(displayValue: string): number {
  const n = Number(formatAmountForAPI(displayValue));
  return Number.isFinite(n) ? n : 0;
}

function autoSplitSummary(
  mode: "manual" | "auto",
  totalDisplay: string,
  truckCount: number,
  currency: string,
): string | null {
  if (mode !== "auto" || !totalDisplay || truckCount === 0) return null;
  const total = amountNumber(totalDisplay);
  if (!total) return null;
  if (truckCount === 1) {
    return `One truck on this trip — it receives the full ${money(total, currency)} total. Add another truck to split the amount.`;
  }
  const perTruck = total / truckCount;
  return `${money(total, currency)} total split equally — ${money(perTruck.toString(), currency)} per truck.`;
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
  const [quotationMode, setQuotationMode] = useState<"manual" | "auto">("auto");
  const [totalQuotation, setTotalQuotation] = useState("");
  const [displayTotalQuotation, setDisplayTotalQuotation] = useState("");
  const [advancePercentage, setAdvancePercentage] = useState("");
  const [fxRates, setFxRates] = useState<Record<CurrencyCode, string>>(() => buildFxRatesState("TZS"));
  const [assignments, setAssignments] = useState<DraftAssignment[]>([]);
  const [editingTruckId, setEditingTruckId] = useState<string | null>(null);
  const [clientOptions, setClientOptions] = useState<SearchableOption[]>([]);
  const [clientsLoading, setClientsLoading] = useState(true);

  const fxFieldConfigs = useMemo(() => determineFxFieldConfigs(currency), [currency]);
  // Pre-fill blank USD/TZS rates from Settings → Exchange rate. The trip saves
  // its own copy in fx_rates, so a later change to the default never alters it.
  const defaultTzsPerUsd = useDefaultExchangeRate();
  useEffect(() => {
    if (defaultTzsPerUsd) setFxRates((prev) => buildFxRatesState(currency, prev, defaultTzsPerUsd));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultTzsPerUsd]);
  const fxRateSummary = useMemo(
    () => formatFxRatesSummary(currency, buildFxRatesPayload(currency, fxRates, fxFieldConfigs), fxFieldConfigs),
    [currency, fxRates, fxFieldConfigs],
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<Date | null>(null);
  const [partialTrip, setPartialTrip] = useState<{ id: string; assigned: number; total: number } | null>(null);
  const draftReady = useRef(false);

  const editingTruck = editingTruckId ? assignments.find((a) => a.tempId === editingTruckId) : null;
  const editingTruckIndex = editingTruckId ? assignments.findIndex((a) => a.tempId === editingTruckId) : -1;
  const formTopRef = useRef<HTMLDivElement>(null);

  const usedVehicles = useMemo(
    () => new Set(assignments.filter((a) => a.tempId !== editingTruckId && a.vehicle).map((a) => a.vehicle)),
    [assignments, editingTruckId],
  );
  const usedTrailers = useMemo(
    () => new Set(assignments.filter((a) => a.tempId !== editingTruckId && a.trailer).map((a) => a.trailer)),
    [assignments, editingTruckId],
  );
  const usedDrivers = useMemo(
    () => new Set(assignments.filter((a) => a.tempId !== editingTruckId && a.driver).map((a) => a.driver)),
    [assignments, editingTruckId],
  );

  function scrollToFormTop() {
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    scrollToFormTop();
  }, [step]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TRIP_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        setStep(Math.max(1, Math.min(3, Number(draft.step) || 1)));
        setClient(draft.client || "");
        setClientLabel(draft.clientLabel || "");
        setOrigin(draft.origin || "");
        setDestination(draft.destination || "");
        setDirection(draft.direction === "return" ? "return" : "go");
        setDepartureDate(draft.departureDate || "");
        setExpectedReturnDate(draft.expectedReturnDate || "");
        setDescription(draft.description || "");
        setSpecialInstructions(draft.specialInstructions || "");
        setCurrency(draft.currency || "TZS");
        setQuotationMode(draft.quotationMode === "manual" ? "manual" : "auto");
        setTotalQuotation(draft.totalQuotation || "");
        setDisplayTotalQuotation(draft.displayTotalQuotation || "");
        setAdvancePercentage(draft.advancePercentage || "");
        if (draft.fxRates) setFxRates(draft.fxRates);
        if (Array.isArray(draft.assignments)) setAssignments(draft.assignments);
        if (draft.savedAt) setDraftSavedAt(new Date(draft.savedAt));
      }
    } catch {
      localStorage.removeItem(TRIP_DRAFT_KEY);
    } finally {
      draftReady.current = true;
    }
  }, []);

  useEffect(() => {
    if (!draftReady.current || partialTrip) return;
    const timer = window.setTimeout(() => {
      const savedAt = new Date();
      localStorage.setItem(TRIP_DRAFT_KEY, JSON.stringify({
        step, client, clientLabel, origin, destination, direction, departureDate,
        expectedReturnDate, description, specialInstructions, currency,
        quotationMode, totalQuotation, displayTotalQuotation, advancePercentage,
        fxRates, assignments, savedAt: savedAt.toISOString(),
      }));
      setDraftSavedAt(savedAt);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    step, client, clientLabel, origin, destination, direction, departureDate,
    expectedReturnDate, description, specialInstructions, currency,
    quotationMode, totalQuotation, displayTotalQuotation, advancePercentage,
    fxRates, assignments, partialTrip,
  ]);

  useEffect(() => {
    setClientsLoading(true);
    fetchAllListItems<{ id: string; name: string }>(
      "/api/v1/clients/?service_tab=transport&status=active",
    )
      .then((rows) => setClientOptions(rows.map((c) => ({
        value: c.id,
        label: formatClientName(c.name) || c.name,
        meta: { rawLabel: c.name },
      }))))
      .catch(() => setClientOptions([]))
      .finally(() => setClientsLoading(false));
  }, []);

  function recalcAutoQuotation(rows: DraftAssignment[]): DraftAssignment[] {
    return quotationMode === "auto" && displayTotalQuotation
      ? applyAutoQuotation(rows, displayTotalQuotation)
      : rows;
  }

  function perTruckAutoAmount(totalDisplay: string, truckCount: number): string {
    if (!totalDisplay || truckCount === 0) return "";
    const total = amountNumber(totalDisplay);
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
    setFxRates(buildFxRatesState(nextCurrency, fxRates, defaultTzsPerUsd));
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

  function updateAssignment(tempId: string, patch: Partial<DraftAssignment>) {
    setAssignments((rows) => rows.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
    setErrors((prev) => {
      const next = { ...prev };
      const idx = assignments.findIndex((a) => a.tempId === tempId);
      if (idx >= 0) {
        for (const key of Object.keys(prev)) {
          if (key.startsWith(`assignment_${idx}_`)) delete next[key];
        }
      }
      delete next.assignments;
      delete next.editing_truck;
      return next;
    });
  }

  function updateAssignmentField(tempId: string, field: keyof DraftAssignment, value: string) {
    setAssignments((rows) => {
      const index = rows.findIndex((r) => r.tempId === tempId);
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
      const idx = assignments.findIndex((a) => a.tempId === tempId);
      if (idx >= 0) {
        delete next[`assignment_${idx}_${field}`];
      }
      delete next.assignments;
      delete next.editing_truck;
      return next;
    });
  }

  function handleAddTruck() {
    const truck = emptyAssignment();
    let next = [...assignments, truck];
    if (quotationMode === "auto" && displayTotalQuotation) {
      next = applyAutoQuotation(next, displayTotalQuotation);
    }
    setAssignments(next);
    setEditingTruckId(truck.tempId);
    setErrors((prev) => {
      const nextErrors = { ...prev };
      delete nextErrors.assignments;
      return nextErrors;
    });
  }

  function handleEditTruck(tempId: string) {
    setEditingTruckId(tempId);
  }

  function handleCancelEdit() {
    const truck = assignments.find((a) => a.tempId === editingTruckId);
    if (truck && !truck.vehicle && !truck.driver) {
      setAssignments((rows) => recalcAutoQuotation(rows.filter((r) => r.tempId !== editingTruckId)));
    }
    setEditingTruckId(null);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.editing_truck;
      if (editingTruckIndex >= 0) {
        for (const key of Object.keys(prev)) {
          if (key.startsWith(`assignment_${editingTruckIndex}_`)) delete next[key];
        }
      }
      return next;
    });
  }

  function validateSingleTruck(truck: DraftAssignment, index: number) {
    const e: Record<string, string> = {};
    if (!truck.vehicle) e[`assignment_${index}_vehicle`] = "Select a vehicle.";
    if (!truck.driver) e[`assignment_${index}_driver`] = "Select a driver.";
    if (!truck.cargo_description.trim()) e[`assignment_${index}_cargo_description`] = "Cargo description is required.";
    if (truck.cargo_type === "loose" && quotationMode === "manual") {
      const w = parseFloat(truck.cargo_weight);
      if (!Number.isFinite(w) || w <= 0) e[`assignment_${index}_cargo_weight`] = "Cargo weight is required.";
      const r = parseFloat(truck.rate_per_tonne);
      if (!Number.isFinite(r) || r <= 0) e[`assignment_${index}_rate_per_tonne`] = "Rate per tonne is required.";
    }
    const v = validateFormattedAmount(truck.displayAmount, currency);
    if (!v.isValid) e[`assignment_${index}_amount`] = v.error ?? "Enter a valid quotation.";
    return e;
  }

  function handleSaveTruck(tempId: string) {
    const index = assignments.findIndex((a) => a.tempId === tempId);
    const truck = assignments[index];
    if (!truck) return;

    const truckErrors = validateSingleTruck(truck, index);
    if (Object.keys(truckErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...truckErrors }));
      setBanner("Fill in all required truck fields before saving.");
      return;
    }

    setBanner(null);
    setEditingTruckId(null);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.editing_truck;
      for (const key of Object.keys(prev)) {
        if (key.startsWith(`assignment_${index}_`)) delete next[key];
      }
      return next;
    });
  }

  function handleRemoveTruck(tempId: string) {
    if (!confirm("Remove this truck assignment?")) return;
    setAssignments((rows) => recalcAutoQuotation(rows.filter((r) => r.tempId !== tempId)));
    if (editingTruckId === tempId) setEditingTruckId(null);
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
    if (editingTruckId) {
      e.editing_truck = "Save or cancel the truck you are editing before continuing.";
    }
    if (assignments.length === 0) e.assignments = "Add at least one truck assignment.";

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
      Object.assign(e, validateSingleTruck(a, i));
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
    if (partialTrip) return;
    if (!validateStep1() || !validateStep2()) {
      const nextStep = validateStep1() ? 2 : 1;
      setStep(nextStep);
      scrollToFormTop();
      return;
    }
    setSaving(true);
    setBanner(null);
    let createdTripId: string | null = null;
    let assignedCount = 0;
    try {
      const rows = assignments.filter((a) => a.vehicle && a.driver);
      const totalFromTrucks = rows.reduce((sum, r) => sum + amountNumber(r.displayAmount), 0);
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
      createdTripId = String(trip.id);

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
        assignedCount += 1;
      }

      localStorage.removeItem(TRIP_DRAFT_KEY);
      router.push(`/trips/${trip.id}`);
    } catch (err: any) {
      if (createdTripId) {
        localStorage.removeItem(TRIP_DRAFT_KEY);
        setPartialTrip({ id: createdTripId, assigned: assignedCount, total: assignments.length });
        setBanner(`The trip was created, but only ${assignedCount} of ${assignments.length} truck assignments were saved. Open the trip to finish the remaining assignments.`);
        setStep(3);
        scrollToFormTop();
        return;
      }
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(d)) {
          fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        }
        setErrors(fieldErrors);
        setBanner("Couldn't create the trip — check the highlighted fields.");
        setStep(1);
        scrollToFormTop();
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
    : activeAssignments.reduce((sum, a) => sum + amountNumber(a.displayAmount), 0);
  const departureYear = departureDate ? new Date(departureDate).getFullYear() : "—";
  const autoSplitHint = autoSplitSummary(quotationMode, displayTotalQuotation, assignments.length, currency);
  const looseAutoCalc = (row: DraftAssignment) => (
    quotationMode === "manual"
    && row.cargo_type === "loose"
    && row.cargo_weight
    && row.rate_per_tonne
  );

  return (
    <div ref={formTopRef}>
    <Card className="w-full overflow-hidden">
      <div className="border-b border-ink-100 bg-ink-50/50 px-4 py-4 sm:px-6">
        <WorkflowStepper
          steps={[...STEPS]}
          current={step - 1}
          onStepClick={(index) => { setBanner(null); setStep(index + 1); }}
        />
      </div>

      <div className="space-y-6 p-6">
        <div className="flex min-h-5 items-center justify-between gap-3 text-xs text-ink-400">
          <span>Step {step} of {STEPS.length}</span>
          {draftSavedAt && !partialTrip && <span>Draft saved {draftSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
        </div>

        {(banner || Object.keys(errors).length > 0) && (
          <div role="alert" className="rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
            <p className="font-semibold">{banner || "Please fix the highlighted fields."}</p>
            {Object.keys(errors).length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                {[...new Set(Object.values(errors))].slice(0, 6).map((message) => <li key={message}>{message}</li>)}
              </ul>
            )}
            {partialTrip && (
              <Link href={`/trips/${partialTrip.id}`} className="mt-3 inline-flex font-semibold text-brand-700 underline underline-offset-2">
                Open created trip
              </Link>
            )}
          </div>
        )}
        {step === 1 && (
          <>
            <div>
              <h2 className="text-lg font-semibold text-ink-900">Trip information</h2>
              <p className="text-sm text-ink-500">Enter the basic information about the trip. The trip number (for example 001/2026) is assigned automatically when you submit.</p>
            </div>

            <FormSection title="Route details" description="Choose the client, route and direction of travel.">
              <SearchableSelect
                label="Client *"
                placeholder={clientsLoading ? "Loading clients…" : "Select a client…"}
                value={client}
                onChange={(v, opt) => { setClient(v); setClientLabel(opt?.label ?? ""); }}
                options={clientOptions}
                loadingOptions={clientsLoading}
                formatLabel={formatClientName}
                error={errors.client}
              />

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
                <span className="mb-2 block text-sm font-medium text-ink-700">Trip direction</span>
                <div className="flex flex-wrap gap-6">
                  <Radio name="direction" label="Go" checked={direction === "go"} onChange={() => setDirection("go")} />
                  <Radio name="direction" label="Return" checked={direction === "return"} onChange={() => setDirection("return")} />
                </div>
                <p className="mt-1 text-xs text-ink-400">Outbound (Go) or return leg (Return) for organization.</p>
              </div>
            </FormSection>

            <FormSection title="Schedule and instructions" description="Set the dates and add information shared by every assigned truck.">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label="Departure date *" type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} error={errors.departure_date} />
                <Field label="Expected return date" type="date" value={expectedReturnDate} onChange={(e) => setExpectedReturnDate(e.target.value)} />
              </div>
              <TextArea label="Trip description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
                placeholder="Enter a general description of the trip (optional)" />
              <TextArea label="Special instructions" value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} rows={3}
                placeholder="Enter any special instructions for all trucks on this trip (optional)" />
            </FormSection>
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
                  <span className="mb-2 block text-sm font-medium text-ink-700">Exchange rates *</span>
                  <p className="mb-3 text-xs text-ink-400">
                    Provide the current rate for each conversion shown. Example: if 1 USD equals 2,700 TZS,
                    type <span className="font-semibold text-ink-600">2700</span> in the &quot;1 USD = TZS&quot; field.
                    {defaultTzsPerUsd ? <> Pre-filled from the workspace default (1 USD = {defaultTzsPerUsd.toLocaleString()} TZS); this trip keeps its own rate.</> : null}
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
                  <span className="mb-2 block text-sm font-medium text-ink-700">Quotation mode *</span>
                  <div className="flex flex-wrap gap-6">
                    <Radio name="quotationMode" label="Auto" checked={quotationMode === "auto"}
                      onChange={() => handleQuotationModeChange("auto")} />
                    <Radio name="quotationMode" label="Manual" checked={quotationMode === "manual"}
                      onChange={() => handleQuotationModeChange("manual")} />
                  </div>
                  <p className="mt-1 text-xs text-ink-400">
                    {quotationMode === "manual"
                      ? "Enter quotation per truck. For loose cargo, weight × rate auto-calculates the amount."
                      : "Enter a total quotation — it will be split equally across all trucks."}
                  </p>
                </div>

                {quotationMode === "auto" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field
                      label="Total quotation *"
                      type="text"
                      inputMode="decimal"
                      value={displayTotalQuotation}
                      onChange={(e) => handleTotalQuotationChange(e.target.value)}
                      placeholder={getAmountPlaceholder(currency)}
                      error={errors.total_quotation}
                    />
                    <Field
                      label="Advance %"
                      type="number"
                      min={0}
                      max={100}
                      step={0.01}
                      value={advancePercentage}
                      onChange={(e) => setAdvancePercentage(e.target.value)}
                      placeholder="30"
                      error={errors.advance_payment_percentage}
                    />
                    {assignments.length > 1 && displayTotalQuotation && (
                      <p className="self-end pb-2 text-xs text-brand-700 sm:col-span-3">
                        Per truck: {perTruckAutoAmount(displayTotalQuotation, assignments.length)}
                      </p>
                    )}
                  </div>
                ) : (
                  <Field
                    label="Advance %"
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={advancePercentage}
                    onChange={(e) => setAdvancePercentage(e.target.value)}
                    placeholder="30"
                    error={errors.advance_payment_percentage}
                  />
                )}
              </div>
            </Card>

            {(errors.assignments || errors.editing_truck) && (
              <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">
                {errors.editing_truck ?? errors.assignments}
              </p>
            )}

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-ink-900">
                  Assigned trucks ({assignments.length})
                </h3>
                {!editingTruckId && (
                  <Button type="button" onClick={handleAddTruck}>+ Add truck</Button>
                )}
              </div>

              {!editingTruckId && assignments.length > 0 && (
                <div className="space-y-3">
                  {autoSplitHint && (
                    <p className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
                      {autoSplitHint}
                    </p>
                  )}
                  {assignments.map((row, i) => (
                    <Card key={row.tempId} className="border border-ink-100 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink-100 text-xs font-bold text-ink-600">
                              {i + 1}
                            </span>
                            <IconTruck className="h-4 w-4 shrink-0 text-brand-500" />
                            <span className="truncate font-semibold text-ink-900">{truckUnitLabel(row)}</span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
                            <span className="inline-flex items-center gap-1">
                              <IconUsers className="h-3.5 w-3.5 text-ink-400" />
                              {row.driverLabel || "—"}
                            </span>
                            <span className="text-ink-300">·</span>
                            <span className="text-ink-500">{cargoTypeLabel(row.cargo_type)}</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-end justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                          <div className="text-left sm:text-right">
                            <div className="text-xs text-ink-400">{truckQuotationCaption(quotationMode, assignments.length)}</div>
                            <div className="text-base font-semibold text-ink-900">
                              {row.quotation_amount ? money(row.quotation_amount, currency) : "—"}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => handleEditTruck(row.tempId)}
                              className="text-xs font-semibold text-brand-600 hover:underline">Edit</button>
                            <button type="button" onClick={() => handleRemoveTruck(row.tempId)}
                              className="text-xs font-semibold text-error-600 hover:underline">Remove</button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {!editingTruckId && assignments.length === 0 && (
                <div className="rounded-xl border-2 border-dashed border-ink-200 bg-ink-50 px-6 py-12 text-center">
                  <IconTruck className="mx-auto h-10 w-10 text-ink-300" />
                  <p className="mt-3 text-sm text-ink-500">No trucks assigned yet. Click &quot;Add truck&quot; to get started.</p>
                </div>
              )}

              {editingTruck && editingTruckIndex >= 0 && (
                <Card className="border border-ink-100 p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-ink-800">
                      {!editingTruck.vehicle && !editingTruck.driver ? "Add new truck" : "Edit truck assignment"}
                    </span>
                    <div className="flex gap-2">
                      <Button type="button" onClick={() => handleSaveTruck(editingTruck.tempId)}>Save</Button>
                      <Button type="button" variant="ghost" onClick={handleCancelEdit}>Cancel</Button>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <SearchableSelect
                        label="Horse / tractor *"
                        placeholder="Search available horses…"
                        value={editingTruck.vehicle}
                        onChange={(v, opt) => {
                          const defaultDriver = opt?.meta?.default_driver as string | undefined;
                          const defaultDriverName = opt?.meta?.default_driver_name as string | undefined;
                          updateAssignment(editingTruck.tempId, {
                            vehicle: v,
                            vehicleLabel: opt?.label ?? "",
                            vehiclePlate: opt?.description?.replace("Plate ", "") ?? opt?.label ?? "",
                            ...(defaultDriver ? {
                              driver: defaultDriver,
                              driverLabel: defaultDriverName ?? "",
                              driverLocked: true,
                            } : { driverLocked: false }),
                          });
                        }}
                        endpoint="/api/v1/vehicles/available/"
                        params={{ vehicle_type: "truck,fuso" }}
                        mapItem={(v: any) => {
                          if (usedVehicles.has(v.id)) return null as any;
                          return {
                            value: v.id,
                            label: v.name ?? v.plate_number,
                            description: v.plate_number ? `Plate ${v.plate_number}` : undefined,
                            meta: {
                              default_driver: v.default_driver,
                              default_driver_name: v.default_driver_name,
                            },
                          };
                        }}
                        error={errors[`assignment_${editingTruckIndex}_vehicle`]}
                      />
                      <SearchableSelect
                        label="Trailer (optional)"
                        placeholder="Search available trailers…"
                        value={editingTruck.trailer}
                        onChange={(v, opt) => updateAssignment(editingTruck.tempId, {
                          trailer: v,
                          trailerLabel: opt?.label ?? "",
                          trailerPlate: opt?.description?.replace("Plate ", "") ?? opt?.label ?? "",
                        })}
                        endpoint="/api/v1/vehicles/available/"
                        params={{ vehicle_type: "trailer" }}
                        mapItem={(v: any) => {
                          if (usedTrailers.has(v.id)) return null as any;
                          return {
                            value: v.id,
                            label: v.name ?? v.plate_number,
                            description: v.plate_number ? `Plate ${v.plate_number}` : undefined,
                          };
                        }}
                        hint="Optional — pair a trailer with the horse to form the truck unit."
                      />
                      <div>
                        <SearchableSelect
                          label="Driver *"
                          placeholder="Search available drivers…"
                          value={editingTruck.driver}
                          onChange={(v, opt) => updateAssignment(editingTruck.tempId, {
                            driver: v,
                            driverLabel: opt?.label ?? "",
                            driverLocked: false,
                          })}
                          endpoint="/api/v1/drivers/available/"
                          mapItem={(d: any) => {
                            if (usedDrivers.has(d.id)) return null as any;
                            return {
                              value: d.id,
                              label: d.full_name,
                              description: d.phone ?? undefined,
                            };
                          }}
                          disabled={!!editingTruck.driverLocked}
                          hint={editingTruck.driverLocked ? "Default driver from truck pairing." : undefined}
                          initialOption={editingTruck.driver ? { value: editingTruck.driver, label: editingTruck.driverLabel } : undefined}
                          error={errors[`assignment_${editingTruckIndex}_driver`]}
                        />
                        {editingTruck.driverLocked && (
                          <button
                            type="button"
                            className="mt-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                            onClick={() => updateAssignment(editingTruck.tempId, { driverLocked: false })}
                          >
                            Override driver
                          </button>
                        )}
                      </div>
                    </div>

                    {(editingTruck.vehicle || editingTruck.trailer) && (
                      <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
                        Truck unit: <span className="font-semibold">{truckUnitLabel(editingTruck)}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Select
                        label="Cargo type *"
                        value={editingTruck.cargo_type}
                        onChange={(e) => updateAssignmentField(editingTruck.tempId, "cargo_type", e.target.value)}
                      >
                        <option value="loose">Loose cargo</option>
                        <option value="container">Container</option>
                      </Select>

                      {editingTruck.cargo_type === "container" && (
                        <>
                          <Select
                            label="Container type"
                            value={editingTruck.container_type}
                            onChange={(e) => updateAssignmentField(editingTruck.tempId, "container_type", e.target.value)}
                          >
                            <option value="">Select type…</option>
                            {CONTAINER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </Select>
                          <Field
                            label="Container number"
                            value={editingTruck.container_number}
                            onChange={(e) => updateAssignmentField(editingTruck.tempId, "container_number", e.target.value)}
                            placeholder="e.g. MSCU1234567"
                          />
                        </>
                      )}

                      {editingTruck.cargo_type === "loose" && (
                        <>
                          <Field
                            label={`Cargo weight (tonnes)${quotationMode === "manual" ? " *" : ""}`}
                            type="number"
                            min={0}
                            step={0.001}
                            value={editingTruck.cargo_weight}
                            onChange={(e) => updateAssignmentField(editingTruck.tempId, "cargo_weight", e.target.value)}
                            placeholder="Enter weight in tonnes"
                            error={errors[`assignment_${editingTruckIndex}_cargo_weight`]}
                          />
                          {quotationMode === "manual" && (
                            <Field
                              label="Rate per tonne *"
                              type="text"
                              inputMode="decimal"
                              value={editingTruck.displayRate}
                              onChange={(e) => updateAssignmentField(editingTruck.tempId, "displayRate", e.target.value)}
                              placeholder={getAmountPlaceholder(currency)}
                              error={errors[`assignment_${editingTruckIndex}_rate_per_tonne`]}
                            />
                          )}
                        </>
                      )}
                    </div>

                    <TextArea
                      label="Cargo description *"
                      value={editingTruck.cargo_description}
                      onChange={(e) => updateAssignmentField(editingTruck.tempId, "cargo_description", e.target.value)}
                      rows={2}
                      placeholder="Describe the cargo being transported"
                      error={errors[`assignment_${editingTruckIndex}_cargo_description`]}
                    />

                    <Field
                      label={`Quotation amount (${currency}) *`}
                      type="text"
                      inputMode="decimal"
                      value={editingTruck.displayAmount}
                      onChange={(e) => updateAssignmentField(editingTruck.tempId, "displayAmount", e.target.value)}
                      placeholder={getAmountPlaceholder(currency)}
                      error={errors[`assignment_${editingTruckIndex}_amount`]}
                      readOnly={quotationMode === "auto" || !!looseAutoCalc(editingTruck)}
                      hint={
                        quotationMode === "auto"
                          ? "Auto-calculated from total quotation."
                          : looseAutoCalc(editingTruck)
                            ? "Auto-calculated from weight × rate."
                            : undefined
                      }
                    />

                    <TextArea
                      label="Special instructions (this truck)"
                      value={editingTruck.special_instructions}
                      onChange={(e) => updateAssignmentField(editingTruck.tempId, "special_instructions", e.target.value)}
                      rows={2}
                      placeholder="Any special instructions for this truck (optional)"
                    />
                  </div>
                </Card>
              )}
            </div>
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
                  <dt className="text-ink-500">Trip number</dt>
                  <dd className="font-medium text-ink-900">Given on submit (next number/{departureYear})</dd>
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

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ink-800">Truck assignments ({activeAssignments.length})</h3>
              {quotationMode === "auto" && displayTotalQuotation && activeAssignments.length > 0 && (
                <p className="text-sm text-ink-600">
                  {autoSplitSummary(quotationMode, displayTotalQuotation, activeAssignments.length, currency)}
                </p>
              )}
              {activeAssignments.map((a, i) => (
                <div key={a.tempId} className="rounded-xl border border-ink-100 px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-medium text-ink-800">
                        <span className="text-xs font-bold text-ink-400">#{i + 1}</span>
                        <IconTruck className="h-4 w-4 text-brand-500" />
                        {truckUnitLabel(a)}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-ink-600">
                        <IconUsers className="h-3.5 w-3.5 text-ink-400" />
                        {a.driverLabel}
                        <span className="text-ink-300">·</span>
                        <span className="text-ink-500">{cargoTypeLabel(a.cargo_type)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-ink-400">{truckQuotationCaption(quotationMode, activeAssignments.length)}</div>
                      <div className="font-semibold text-ink-900">{money(a.quotation_amount, currency)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <StickyActionBar leading={
            step > 1 ? (
              <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>Back</Button>
            ) : (
              <Link href="/trips"><Button type="button" variant="ghost">Cancel</Button></Link>
            )
          }>
            {step < 3 ? (
              <Button type="button" onClick={nextStep}>Continue</Button>
            ) : partialTrip ? (
              <Link href={`/trips/${partialTrip.id}`}><Button type="button">Open trip</Button></Link>
            ) : (
              <Button type="button" loading={saving} onClick={submit}>Create trip</Button>
            )}
        </StickyActionBar>
      </div>
    </Card>
    </div>
  );
}
