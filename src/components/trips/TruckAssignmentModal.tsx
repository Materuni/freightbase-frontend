"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  formatAmountForDisplay,
  parseAmountFromDisplay,
  getAmountPlaceholder,
  validateFormattedAmount,
  formatAmountForAPI,
} from "@/lib/amountFormatting";
import { Button, Field, TextArea, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import type { TruckAssignment } from "./types";
import { truckUnitLabel } from "./formatters";

const CONTAINER_TYPES = [
  { value: "20ft", label: "20ft" },
  { value: "40ft", label: "40ft" },
  { value: "20ft_hc", label: "20ft High Cube" },
  { value: "40ft_hc", label: "40ft High Cube" },
];

interface TruckAssignmentModalProps {
  open: boolean;
  tripId: string;
  currency: string;
  assignment?: TruckAssignment | null;
  existingAssignments?: TruckAssignment[];
  onClose: () => void;
  onDone: () => void;
}

export function TruckAssignmentModal({
  open, tripId, currency, assignment, existingAssignments = [], onClose, onDone,
}: TruckAssignmentModalProps) {
  const isEdit = !!assignment;
  const [vehicle, setVehicle] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [trailer, setTrailer] = useState("");
  const [trailerLabel, setTrailerLabel] = useState("");
  const [trailerPlate, setTrailerPlate] = useState("");
  const [driver, setDriver] = useState("");
  const [driverLabel, setDriverLabel] = useState("");
  const [driverLocked, setDriverLocked] = useState(false);
  const [displayAmount, setDisplayAmount] = useState("");
  const [amount, setAmount] = useState("");
  const [cargoType, setCargoType] = useState<"loose" | "container">("loose");
  const [cargoWeight, setCargoWeight] = useState("");
  const [displayRate, setDisplayRate] = useState("");
  const [ratePerTonne, setRatePerTonne] = useState("");
  const [cargoDescription, setCargoDescription] = useState("");
  const [containerType, setContainerType] = useState("");
  const [containerNumber, setContainerNumber] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const usedVehicles = useMemo(
    () => new Set(existingAssignments.filter((a) => a.id !== assignment?.id && a.vehicle).map((a) => a.vehicle)),
    [existingAssignments, assignment?.id],
  );
  const usedTrailers = useMemo(
    () => new Set(existingAssignments.filter((a) => a.id !== assignment?.id && a.trailer).map((a) => a.trailer!)),
    [existingAssignments, assignment?.id],
  );
  const usedDrivers = useMemo(
    () => new Set(existingAssignments.filter((a) => a.id !== assignment?.id && a.driver).map((a) => a.driver)),
    [existingAssignments, assignment?.id],
  );

  useEffect(() => {
    if (!open) return;
    setVehicle(assignment?.vehicle ?? "");
    setVehicleLabel(assignment?.vehicle_name ?? "");
    setVehiclePlate(assignment?.vehicle_plate ?? "");
    setTrailer(assignment?.trailer ?? "");
    setTrailerLabel(assignment?.trailer_name ?? "");
    setTrailerPlate(assignment?.trailer_plate ?? "");
    setDriver(assignment?.driver ?? "");
    setDriverLabel(assignment?.driver_name ?? "");
    setDriverLocked(false);
    const q = assignment?.quotation_amount ?? "";
    setAmount(q);
    setDisplayAmount(q ? formatAmountForDisplay(q, currency) : "");
    setCargoType((assignment?.cargo_type as "loose" | "container") ?? "loose");
    setCargoWeight(assignment?.cargo_weight ?? "");
    const rate = assignment?.rate_per_tonne ?? "";
    setRatePerTonne(rate);
    setDisplayRate(rate ? formatAmountForDisplay(rate, currency) : "");
    setCargoDescription(assignment?.cargo_description ?? "");
    setContainerType(assignment?.container_type ?? "");
    setContainerNumber(assignment?.container_number ?? "");
    setSpecialInstructions(assignment?.special_instructions ?? "");
    setErrors({});
    setError(null);
  }, [open, assignment, currency]);

  function handleVehicleChange(v: string, opt?: { label?: string; description?: string; meta?: Record<string, unknown> }) {
    setVehicle(v);
    setVehicleLabel(opt?.label ?? "");
    setVehiclePlate(opt?.description?.replace("Plate ", "") ?? opt?.label ?? "");
    const defaultDriver = opt?.meta?.default_driver as string | undefined;
    const defaultDriverName = opt?.meta?.default_driver_name as string | undefined;
    if (defaultDriver) {
      setDriver(defaultDriver);
      setDriverLabel(defaultDriverName ?? "");
      setDriverLocked(true);
    } else {
      setDriverLocked(false);
    }
  }

  function handleAmountChange(raw: string) {
    const clean = parseAmountFromDisplay(raw);
    setAmount(clean);
    setDisplayAmount(formatAmountForDisplay(clean, currency));
  }

  function handleRateChange(raw: string) {
    const clean = parseAmountFromDisplay(raw);
    setRatePerTonne(clean);
    setDisplayRate(formatAmountForDisplay(clean, currency));
    const w = parseFloat(cargoWeight);
    const r = parseFloat(clean);
    if (cargoType === "loose" && Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
      const calculated = (w * r).toString();
      setAmount(calculated);
      setDisplayAmount(formatAmountForDisplay(calculated, currency));
    }
  }

  function handleWeightChange(raw: string) {
    setCargoWeight(raw);
    const w = parseFloat(raw);
    const r = parseFloat(ratePerTonne);
    if (cargoType === "loose" && Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
      const calculated = (w * r).toString();
      setAmount(calculated);
      setDisplayAmount(formatAmountForDisplay(calculated, currency));
    }
  }

  function handleCargoTypeChange(value: "loose" | "container") {
    setCargoType(value);
    if (value === "container") {
      setCargoWeight("");
      setRatePerTonne("");
      setDisplayRate("");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const eMap: Record<string, string> = {};
    if (!vehicle) eMap.vehicle = "Select a vehicle.";
    if (!driver) eMap.driver = "Select a driver.";
    if (!cargoDescription.trim()) eMap.cargo_description = "Cargo description is required.";
    if (cargoType === "loose") {
      const w = parseFloat(cargoWeight);
      if (!Number.isFinite(w) || w <= 0) eMap.cargo_weight = "Cargo weight is required.";
      const r = parseFloat(ratePerTonne);
      if (!Number.isFinite(r) || r <= 0) eMap.rate_per_tonne = "Rate per tonne is required.";
    }
    const v = validateFormattedAmount(displayAmount, currency);
    if (!v.isValid) eMap.amount = v.error ?? "Enter a valid quotation.";
    setErrors(eMap);
    if (Object.keys(eMap).length > 0) return;

    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        trip: tripId,
        vehicle,
        driver,
        quotation_amount: formatAmountForAPI(displayAmount),
        cargo_type: cargoType,
        cargo_description: cargoDescription.trim(),
        trailer: trailer || null,
      };
      if (cargoType === "loose") {
        payload.cargo_weight = parseFloat(cargoWeight);
        payload.rate_per_tonne = formatAmountForAPI(displayRate || ratePerTonne);
      } else {
        payload.cargo_weight = null;
        payload.rate_per_tonne = null;
        if (containerType) payload.container_type = containerType;
        if (containerNumber.trim()) payload.container_number = containerNumber.trim();
      }
      if (specialInstructions.trim()) payload.special_instructions = specialInstructions.trim();

      if (isEdit) {
        await api.patch(`/api/v1/truck-assignments/${assignment!.id}/`, payload);
      } else {
        await api.post("/api/v1/truck-assignments/", payload);
      }
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Couldn't save assignment.");
    } finally {
      setSaving(false);
    }
  }

  const autoCalc = cargoType === "loose" && cargoWeight && ratePerTonne;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit truck assignment" : "Add truck assignment"}
      subtitle="Assign a vehicle and driver with cargo and quotation details."
    >
      <form onSubmit={submit} className="space-y-4">
        <SearchableSelect
          label="Horse / tractor *"
          placeholder="Search available horses…"
          value={vehicle}
          onChange={handleVehicleChange}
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
          error={errors.vehicle}
        />
        <SearchableSelect
          label="Trailer (optional)"
          placeholder="Search available trailers…"
          value={trailer}
          onChange={(v, opt) => {
            setTrailer(v);
            setTrailerLabel(opt?.label ?? "");
            setTrailerPlate(opt?.description?.replace("Plate ", "") ?? opt?.label ?? "");
          }}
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
          hint="Optional — pair a trailer with the horse."
        />
        {(vehicle || trailer) && (
          <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">
            Truck unit: <span className="font-semibold">{truckUnitLabel({ vehiclePlate, vehicleLabel, trailerPlate, trailerLabel })}</span>
          </div>
        )}
        <div>
          <SearchableSelect
            label="Driver *"
            placeholder="Search available drivers…"
            value={driver}
            onChange={(v, opt) => {
              setDriver(v);
              setDriverLabel(opt?.label ?? "");
              setDriverLocked(false);
            }}
            endpoint="/api/v1/drivers/available/"
            mapItem={(d: any) => {
              if (usedDrivers.has(d.id)) return null as any;
              return {
                value: d.id,
                label: d.full_name,
                description: d.phone ?? undefined,
              };
            }}
            disabled={driverLocked}
            hint={driverLocked ? "Default driver from truck pairing." : undefined}
            initialOption={driver ? { value: driver, label: driverLabel } : undefined}
            error={errors.driver}
          />
          {driverLocked && (
            <button
              type="button"
              className="mt-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              onClick={() => setDriverLocked(false)}
            >
              Override driver
            </button>
          )}
        </div>

        <Select label="Cargo type *" value={cargoType} onChange={(e) => handleCargoTypeChange(e.target.value as "loose" | "container")}>
          <option value="loose">Loose cargo</option>
          <option value="container">Container</option>
        </Select>

        {cargoType === "container" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Container type" value={containerType} onChange={(e) => setContainerType(e.target.value)}>
              <option value="">Select type…</option>
              {CONTAINER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
            <Field label="Container number" value={containerNumber} onChange={(e) => setContainerNumber(e.target.value)} placeholder="e.g. MSCU1234567" />
          </div>
        )}

        {cargoType === "loose" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Cargo weight (tonnes) *" placeholder="e.g. 28.5" type="number" min={0} step={0.001} value={cargoWeight}
              onChange={(e) => handleWeightChange(e.target.value)} error={errors.cargo_weight} />
            <Field label="Rate per tonne *" type="text" inputMode="decimal" value={displayRate}
              onChange={(e) => handleRateChange(e.target.value)} placeholder={getAmountPlaceholder(currency)} error={errors.rate_per_tonne} />
          </div>
        )}

        <TextArea label="Cargo description *" placeholder="What is being carried? e.g. 600 bags of cement" value={cargoDescription} onChange={(e) => setCargoDescription(e.target.value)}
          rows={2} error={errors.cargo_description} />

        <Field
          label="Quotation *"
          type="text"
          inputMode="decimal"
          value={displayAmount}
          onChange={(e) => handleAmountChange(e.target.value)}
          placeholder={getAmountPlaceholder(currency)}
          error={errors.amount}
          readOnly={!!autoCalc}
          hint={autoCalc ? "Auto-calculated from weight × rate." : undefined}
        />

        <TextArea label="Special instructions" placeholder="Anything the driver should know" value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} rows={2} />

        {error && <p className="text-sm text-error-600">{error}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save" : "Add assignment"}</Button>
        </div>
      </form>
    </Modal>
  );
}
