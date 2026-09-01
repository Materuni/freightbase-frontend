"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useList } from "@/lib/useList";
import { Button, Field, Select, Badge } from "@/components/primitives";
import { Modal } from "@/components/Modal";

interface DriverRecord {
  id: string;
  full_name: string;
  phone: string;
  license_number: string;
  license_issued_date: string | null;
  license_expiry_date: string | null;
  license_status: string | {
    has_license: boolean;
    status: string;
    message: string;
    days_until_expiry: number | null;
  };
  assigned_vehicle: string | null;
  driver_status: string;
}

interface DriverFormModalProps {
  open: boolean;
  driver?: DriverRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

export function DriverFormModal({ open, driver, onClose, onSaved }: DriverFormModalProps) {
  const isEdit = !!driver;
  const { items: vehicles } = useList<{ id: string; name: string }>("/api/v1/vehicles/");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseIssued, setLicenseIssued] = useState("");
  const [licenseExpiry, setLicenseExpiry] = useState("");
  const [assignedVehicle, setAssignedVehicle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(driver?.full_name ?? "");
    setPhone(driver?.phone ?? "");
    setLicenseNumber(driver?.license_number ?? "");
    setLicenseIssued(driver?.license_issued_date ?? "");
    setLicenseExpiry(driver?.license_expiry_date ?? "");
    setAssignedVehicle(driver?.assigned_vehicle ?? "");
    setError(null);
  }, [open, driver]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Full name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        full_name: fullName.trim(),
        phone,
        license_number: licenseNumber,
        license_issued_date: licenseIssued || null,
        license_expiry_date: licenseExpiry || null,
        assigned_vehicle: assignedVehicle || null,
      };
      if (isEdit) {
        await api.patch(`/api/v1/drivers/${driver!.id}/`, payload);
      } else {
        await api.post("/api/v1/drivers/", payload);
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

  const licenseBadge = typeof driver?.license_status === "string" ? driver.license_status : driver?.license_status?.status;
  const licenseMessage = typeof driver?.license_status === "object" ? driver.license_status.message : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? "Edit driver" : "New driver"}
      subtitle={isEdit ? driver?.full_name : "Add a driver to your fleet."}
    >
      <form onSubmit={submit} className="space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Identity</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Full name *" placeholder="e.g. Amina Juma" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Field label="Phone" placeholder="+255 712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Field label="License number" placeholder="e.g. 4021456789" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
            <Field label="License issued" type="date" value={licenseIssued} onChange={(e) => setLicenseIssued(e.target.value)} />
            <div>
              <Field label="License expiry" type="date" value={licenseExpiry} onChange={(e) => setLicenseExpiry(e.target.value)} />
              {isEdit && licenseBadge && (
                <div className="mt-2">
                  <Badge value={licenseBadge} />
                  {licenseMessage && (
                    <p className="mt-1 text-xs text-ink-500">{licenseMessage}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink-900">Default pairing</h3>
          <p className="mt-1 text-xs text-ink-500">
            Permanent pairing used to auto-fill drivers on new trips — not the current trip assignment.
          </p>
          <div className="mt-3">
            <Select label="Default truck (home unit)" value={assignedVehicle} onChange={(e) => setAssignedVehicle(e.target.value)}>
              <option value="">No default truck</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Select>
          </div>
        </div>

        {isEdit && (
          <div>
            <h3 className="text-sm font-semibold text-ink-900">Status</h3>
            <div className="mt-2"><Badge value={driver!.driver_status} /></div>
          </div>
        )}

        {error && <p className="text-sm text-error-600">{error}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Create driver"}</Button>
        </div>
      </form>
    </Modal>
  );
}
