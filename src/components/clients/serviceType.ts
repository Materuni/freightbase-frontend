import type { Client, ClientFormValues, ClientServiceType } from "./types";
import { emptyClientForm } from "./types";

export function serviceTypeFromChecks(clearance: boolean, transport: boolean): ClientServiceType | null {
  if (clearance && transport) return "both";
  if (clearance) return "clearance";
  if (transport) return "transport";
  return null;
}

export function checksFromServiceType(serviceType: string): { clearance: boolean; transport: boolean } {
  return {
    clearance: serviceType === "clearance" || serviceType === "both",
    transport: serviceType === "transport" || serviceType === "both",
  };
}

export function clientToForm(client: Client): ClientFormValues {
  const checks = checksFromServiceType(client.service_type);
  return {
    ...emptyClientForm(),
    name: client.name ?? "",
    email: client.email ?? "",
    phone: client.phone ?? "",
    tin_number: client.tin_number ?? "",
    company_registration_number: client.company_registration_number ?? "",
    physical_address: client.physical_address ?? "",
    city: client.city ?? "",
    country: client.country || "Tanzania",
    postal_address: client.postal_address ?? "",
    preferred_payment_terms: client.preferred_payment_terms ?? "",
    preferred_cargo_types: client.preferred_cargo_types ?? "",
    logistics_contact_name: client.logistics_contact_name ?? "",
    logistics_contact_phone: client.logistics_contact_phone ?? "",
    logistics_contact_email: client.logistics_contact_email ?? "",
    import_license_number: client.import_license_number ?? "",
    preferred_bonded_warehouse: client.preferred_bonded_warehouse ?? "",
    clearance: checks.clearance,
    transport: checks.transport,
    notes: client.notes ?? "",
    status: client.status === "suspended" ? "suspended" : "active",
  };
}

export function formToPayload(values: ClientFormValues, { includeStatus }: { includeStatus: boolean }) {
  const service_type = serviceTypeFromChecks(values.clearance, values.transport);
  const payload: Record<string, string> = {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    tin_number: values.tin_number.trim(),
    company_registration_number: values.company_registration_number.trim(),
    physical_address: values.physical_address.trim(),
    city: values.city.trim(),
    country: values.country.trim(),
    postal_address: values.postal_address.trim(),
    preferred_payment_terms: values.preferred_payment_terms.trim(),
    preferred_cargo_types: values.preferred_cargo_types.trim(),
    logistics_contact_name: values.logistics_contact_name.trim(),
    logistics_contact_phone: values.logistics_contact_phone.trim(),
    logistics_contact_email: values.logistics_contact_email.trim(),
    import_license_number: values.import_license_number.trim(),
    preferred_bonded_warehouse: values.preferred_bonded_warehouse.trim(),
    notes: values.notes.trim(),
  };
  if (service_type) payload.service_type = service_type;
  if (includeStatus) payload.status = values.status;
  return payload;
}

export function validateClientForm(values: ClientFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Client name is required";
  if (!values.clearance && !values.transport) {
    errors.service_type = "At least one service type must be selected";
  }
  return errors;
}
