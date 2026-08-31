export type ClientServiceType = "clearance" | "transport" | "both";
export type ClientStatus = "draft" | "active" | "suspended" | "archived" | "deleted";

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  tin_number: string;
  company_registration_number: string;
  service_type: ClientServiceType;
  city: string;
  country: string;
  physical_address: string;
  postal_address: string;
  preferred_payment_terms: string;
  preferred_cargo_types: string;
  logistics_contact_name: string;
  logistics_contact_phone: string;
  logistics_contact_email: string;
  import_license_number: string;
  preferred_bonded_warehouse: string;
  notes: string;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
}

export interface ClientFormValues {
  name: string;
  email: string;
  phone: string;
  tin_number: string;
  company_registration_number: string;
  physical_address: string;
  city: string;
  country: string;
  postal_address: string;
  preferred_payment_terms: string;
  preferred_cargo_types: string;
  logistics_contact_name: string;
  logistics_contact_phone: string;
  logistics_contact_email: string;
  import_license_number: string;
  preferred_bonded_warehouse: string;
  clearance: boolean;
  transport: boolean;
  notes: string;
  status: "active" | "suspended";
}

export const emptyClientForm = (): ClientFormValues => ({
  name: "",
  email: "",
  phone: "",
  tin_number: "",
  company_registration_number: "",
  physical_address: "",
  city: "",
  country: "Tanzania",
  postal_address: "",
  preferred_payment_terms: "",
  preferred_cargo_types: "",
  logistics_contact_name: "",
  logistics_contact_phone: "",
  logistics_contact_email: "",
  import_license_number: "",
  preferred_bonded_warehouse: "",
  clearance: false,
  transport: false,
  notes: "",
  status: "active",
});
