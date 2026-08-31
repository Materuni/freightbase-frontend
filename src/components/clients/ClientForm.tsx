"use client";
import type { FormEvent, ReactNode } from "react";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import type { ClientFormValues } from "./types";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {children}
    </div>
  );
}

export function ClientForm({
  values,
  onChange,
  errors,
  showStatus = false,
  saving,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  values: ClientFormValues;
  onChange: (next: ClientFormValues) => void;
  errors?: Record<string, string>;
  showStatus?: boolean;
  saving?: boolean;
  submitLabel: string;
  onSubmit: () => void;
  onCancel?: () => void;
}) {
  function set<K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) {
    onChange({ ...values, [key]: value });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Section title="Basic information">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Client name *"
            placeholder="e.g. Kilimanjaro Trading Ltd"
            required
            value={values.name}
            error={errors?.name}
            onChange={(e) => set("name", e.target.value)}
          />
          <Field
            label="Email"
            placeholder="name@company.com"
            type="email"
            value={values.email}
            error={errors?.email}
            onChange={(e) => set("email", e.target.value)}
          />
          <Field
            label="Phone number"
            placeholder="+255 712 345 678"
            value={values.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
          <Field
            label="TIN number"
            placeholder="e.g. 123-456-789"
            value={values.tin_number}
            onChange={(e) => set("tin_number", e.target.value)}
          />
          <Field label="Company registration number" placeholder="e.g. 145678901" value={values.company_registration_number} onChange={(e) => set("company_registration_number", e.target.value)} />
        </div>
      </Section>

      <Section title="Logistics contact">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Contact name" placeholder="e.g. Amina Juma" value={values.logistics_contact_name} onChange={(e) => set("logistics_contact_name", e.target.value)} />
          <Field label="Contact phone" placeholder="+255 712 345 678" value={values.logistics_contact_phone} onChange={(e) => set("logistics_contact_phone", e.target.value)} />
          <Field label="Contact email" placeholder="name@company.com" type="email" value={values.logistics_contact_email} onChange={(e) => set("logistics_contact_email", e.target.value)} />
        </div>
      </Section>

      <Section title="Commercial preferences">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Preferred payment terms" placeholder="e.g. Net 30" value={values.preferred_payment_terms} onChange={(e) => set("preferred_payment_terms", e.target.value)} />
          <Field label="Preferred cargo types" placeholder="e.g. Containers, bulk cargo" value={values.preferred_cargo_types} onChange={(e) => set("preferred_cargo_types", e.target.value)} />
          <Field label="Import licence number" placeholder="Enter the import licence number" value={values.import_license_number} onChange={(e) => set("import_license_number", e.target.value)} />
          <Field label="Preferred bonded warehouse" placeholder="e.g. Kurasini ICD" value={values.preferred_bonded_warehouse} onChange={(e) => set("preferred_bonded_warehouse", e.target.value)} />
        </div>
      </Section>

      <Section title="Address information">
        <TextArea
          label="Physical address / location"
          value={values.physical_address}
          placeholder="e.g. Kigamboni"
          onChange={(e) => set("physical_address", e.target.value)}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="City" placeholder="e.g. Dar es Salaam" value={values.city} onChange={(e) => set("city", e.target.value)} />
          <Field label="Country" placeholder="e.g. Tanzania" value={values.country} onChange={(e) => set("country", e.target.value)} />
        </div>
        <Field
          label="P.O. Box"
          placeholder="e.g. 12345"
          value={values.postal_address}
          inputMode="numeric"
          onChange={(e) => set("postal_address", e.target.value.replace(/[^0-9]/g, ""))}
        />
      </Section>

      <Section title="Services">
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={values.clearance}
              onChange={(e) => set("clearance", e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-600"
            />
            Clearance services
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={values.transport}
              onChange={(e) => set("transport", e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-600"
            />
            Transportation services
          </label>
        </div>
        {errors?.service_type && (
          <p className="text-xs font-medium text-error-600">{errors.service_type}</p>
        )}
      </Section>

      <Section title="Notes">
        <TextArea
          label="Notes"
          placeholder="Anything the team should know about this client"
          value={values.notes}
          rows={3}
          onChange={(e) => set("notes", e.target.value)}
        />
      </Section>

      {showStatus && (
        <Section title="Status">
          <Select
            label="Status"
            value={values.status}
            onChange={(e) => set("status", e.target.value as ClientFormValues["status"])}
            error={errors?.status}
          >
            <option value="active">Active</option>
            <option value="suspended">Inactive</option>
          </Select>
        </Section>
      )}

      <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        )}
        <Button type="submit" loading={saving}>{submitLabel}</Button>
      </div>
    </form>
  );
}
