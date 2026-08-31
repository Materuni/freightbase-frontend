"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, Select, Badge } from "@/components/primitives";
import { Modal } from "@/components/Modal";

interface VehicleRecord {
  id: string;
  name: string;
  plate_number: string;
  vehicle_type: string;
  manufacturer: string;
  model: string;
  year: number | null;
  capacity_tons: string | null;
  operational_status: string;
  default_driver_name?: string | null;
}

interface VehicleFormModalProps {
  open: boolean;
  vehicle?: VehicleRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

const VEHICLE_TYPES = [
  { value: "truck", label: "Truck" },
  { value: "trailer", label: "Trailer" },
  { value: "fuso", label: "Fuso" },
  { value: "pickup", label: "Pickup" },
  { value: "van", label: "Van" },
  { value: "other", label: "Other" },
];

export function VehicleFormModal({ open, vehicle, onClose, onSaved }: VehicleFormModalProps) {
  const isEdit = !!vehicle;

  const [name, setName] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("truck");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [capacityTons, setCapacityTons] = useState("");
  const [defaultDriverName, setDefaultDriverName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(vehicle?.name ?? "");
    setPlateNumber(vehicle?.plate_number ?? "");
    setVehicleType(vehicle?.vehicle_type ?? "truck");
    setManufacturer(vehicle?.manufacturer ?? "");
    setModel(vehicle?.model ?? "");
    setYear(vehicle?.year ? String(vehicle.year) : "");
    setCapacityTons(vehicle?.capacity_tons ?? "");
    setDefaultDriverName(vehicle?.default_driver_name ?? null);
    setError(null);

    if (vehicle?.id) {
      api.get(`/api/v1/vehicles/${vehicle.id}/`)
        .then((r) => setDefaultDriverName(r.data.default_driver_name ?? null))
        .catch(() => {});
    }
  }, [open, vehicle]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !plateNumber.trim()) {
      setError("Name and plate number are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        plate_number: plateNumber.trim(),
        vehicle_type: vehicleType,
        manufacturer,
        model,
        year: year ? Number(year) : null,
        capacity_tons: capacityTons || null,
      };
      if (isEdit) {
        await api.patch(`/api/v1/vehicles/${vehicle!.id}/`, payload);
      } else {
        await api.post("/api/v1/vehicles/", payload);
      }
      onSaved();
      onClose();
    } catch (err: any) {
      const d = err.response?.data;
      setError(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? "Edit vehicle" : "New vehicle"}
      subtitle={isEdit ? vehicle?.name : "Add a truck, trailer, or other vehicle."}
    >
      <form onSubmit={submit} className="space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Identity</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Vehicle name *" placeholder="e.g. Truck 12" value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Plate number *" placeholder="e.g. T 123 ABC" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} />
            <Select label="Type *" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
              {VEHICLE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink-900">Specs</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Manufacturer" placeholder="e.g. Scania" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
            <Field label="Model" placeholder="e.g. R500" value={model} onChange={(e) => setModel(e.target.value)} />
            <Field label="Year" placeholder="e.g. 2019" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
            <Field label="Capacity (tons)" placeholder="e.g. 30" type="number" step="0.001" value={capacityTons} onChange={(e) => setCapacityTons(e.target.value)} />
          </div>
        </div>

        {isEdit && (
          <div>
            <h3 className="text-sm font-semibold text-ink-900">Operational status</h3>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Badge value={vehicle!.operational_status} />
              {defaultDriverName && (
                <span className="text-sm text-ink-600">
                  Default driver: <span className="font-medium text-ink-800">{defaultDriverName}</span>
                </span>
              )}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-error-600">{error}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Create vehicle"}</Button>
        </div>
      </form>
    </Modal>
  );
}
