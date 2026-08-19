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
    physical_address: client.physical_address ?? "",
    city: client.city ?? "",
    country: client.country || "Tanzania",
    postal_address: client.postal_address ?? "",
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
    physical_address: values.physical_address.trim(),
    city: values.city.trim(),
    country: values.country.trim(),
    postal_address: values.postal_address.trim(),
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
