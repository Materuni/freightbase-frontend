"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconFuel } from "@/components/icons";

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));
const vehicle = { name: "vehicle", label: "Vehicle", type: "searchable" as const, endpoint: "/api/v1/vehicles/", labelKey: "name", required: true };
const provider = { name: "provider", label: "Provider", type: "searchable" as const, endpoint: "/api/v1/providers/", labelKey: "name", required: true };

const resources: WorkbenchResource[] = [
  {
    key: "balances", label: "Truck balances", endpoint: "/api/v1/truck-fuel-balances/", canCreate: false, canEdit: false,
    description: "Authoritative fuel-on-truck balances. Use controlled actions so every change creates an auditable transaction.",
    columns: [{ key: "vehicle_plate", label: "Plate" }, { key: "vehicle_name", label: "Vehicle" }, { key: "current_liters", label: "Current litres" }, { key: "reset_opening_liters", label: "Opening litres" }, { key: "last_transaction_date", label: "Last movement", date: true }],
    actions: [
      { label: "Adjust", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/adjust/`, fields: [{ name: "liters", label: "Adjustment litres", type: "number", required: true, hint: "Use a negative amount to reduce the balance." }, { name: "reference_code", label: "Reference" }, { name: "notes", label: "Reason", type: "textarea", required: true }] },
      { label: "Consume", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/record-consumption/`, fields: [{ name: "liters", label: "Litres consumed", type: "number", required: true }, { name: "transaction_date", label: "Date", type: "date", required: true }, { name: "truck_assignment", label: "Truck assignment", type: "searchable", endpoint: "/api/v1/truck-assignments/", labelKey: "truck_unit_display" }, { name: "odometer_reading", label: "Odometer", type: "number" }, { name: "consumption_location", label: "Location" }, { name: "notes", label: "Notes", type: "textarea" }] },
      { label: "Recalculate", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/recalculate/`, description: "Rebuild this cached balance from its immutable transaction ledger." },
      { label: "Reset", tone: "error", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/reset/`, fields: [{ name: "opening_liters", label: "New opening litres", type: "number", required: true }, { name: "notes", label: "Reset reason", type: "textarea", required: true }] },
      { label: "Statement", tone: "ink", method: "get", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/statement/`, resultTitle: "Fuel statement" },
      { label: "Statistics", tone: "ink", method: "get", path: (row) => `/api/v1/truck-fuel-balances/${row.id}/statistics/`, resultTitle: "Fuel statistics" },
    ],
  },
  {
    key: "transactions", label: "Fuel transactions", endpoint: "/api/v1/truck-fuel-transactions/", canCreate: false, canEdit: false,
    description: "Read-only issuance, consumption, and adjustment ledger across every truck.",
    columns: [{ key: "vehicle_plate", label: "Plate" }, { key: "transaction_type", label: "Type", badge: true }, { key: "liters", label: "Litres" }, { key: "balance_before", label: "Before" }, { key: "balance_after", label: "After" }, { key: "transaction_date", label: "Date", date: true }],
  },
  {
    key: "cities", label: "Checkpoint cities", endpoint: "/api/v1/fuel-checkpoint-cities/",
    description: "Reusable route locations used to build fuel checkpoint segments.",
    columns: [{ key: "city_name", label: "City" }, { key: "country", label: "Country" }, { key: "latitude", label: "Latitude" }, { key: "longitude", label: "Longitude" }],
    fields: [{ name: "city_name", label: "City name", required: true }, { name: "country", label: "Country", required: true }, { name: "latitude", label: "Latitude", type: "number" }, { name: "longitude", label: "Longitude", type: "number" }], canDelete: true,
  },
  {
    key: "trip-checkpoints", label: "Trip checkpoints", endpoint: "/api/v1/trip-fuel-checkpoints/",
    description: "Attach ordered fuel checkpoint segments to a trip for consistent consumption planning.",
    columns: [{ key: "from_location_name", label: "From" }, { key: "to_location_name", label: "To" }, { key: "sequence", label: "Sequence" }, { key: "notes", label: "Notes" }],
    fields: [{ name: "trip", label: "Trip", type: "searchable", endpoint: "/api/v1/trips/", labelKey: "reference", required: true }, { name: "fuel_checkpoint", label: "Fuel checkpoint", type: "searchable", endpoint: "/api/v1/fuel-checkpoints/", labelKey: "from_location_name", required: true }, { name: "sequence", label: "Sequence", type: "number", required: true }, { name: "notes", label: "Notes", type: "textarea" }], canDelete: true,
  },
  {
    key: "assets", label: "Office assets", endpoint: "/api/v1/office-assets/",
    description: "Register office vehicles and generators that can receive non-trip fuel orders.",
    columns: [{ key: "name", label: "Asset" }, { key: "plate_or_identifier", label: "Plate / identifier" }, { key: "asset_type", label: "Type", badge: true }, { key: "status", label: "Status", badge: true }],
    fields: [{ name: "name", label: "Asset name", required: true }, { name: "plate_or_identifier", label: "Plate or identifier" }, { name: "asset_type", label: "Asset type", type: "select", required: true, options: [{ value: "vehicle", label: "Office vehicle" }, { value: "generator", label: "Generator" }] }], canDelete: true,
  },
  {
    key: "providers", label: "Provider accounts", endpoint: "/api/v1/providers/",
    description: "Manage provider cash deposits, credit exposure, and repayments from a single balance-aware view.",
    columns: [{ key: "name", label: "Provider" }, { key: "account_reference", label: "Account" }, { key: "cached_cash_balance", label: "Cash balance", money: true }, { key: "cached_amount_owed", label: "Amount owed", money: true }, { key: "credit_limit", label: "Credit limit", money: true }, { key: "allows_credit", label: "Credit enabled" }],
    fields: [{ name: "name", label: "Provider name", required: true }, { name: "contact_phone", label: "Phone" }, { name: "account_reference", label: "Account reference" }, { name: "default_currency", label: "Default currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "credit_limit", label: "Credit limit", type: "money" }, { name: "allows_credit", label: "Provider allows credit", type: "checkbox" }],
    actions: [{ payment: true, label: "Deposit cash", path: (row) => `/api/v1/providers/${row.id}/deposit-cash/`, fields: [{ name: "amount", label: "Amount", type: "money", required: true }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "reference_code", label: "Reference" }, { name: "notes", label: "Notes", type: "textarea" }] }, { payment: true, label: "Repay credit", path: (row) => `/api/v1/providers/${row.id}/repay-credit/`, fields: [{ name: "amount", label: "Amount", type: "money", required: true }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "reference_code", label: "Reference" }, { name: "notes", label: "Notes", type: "textarea" }] }], canDelete: true,
  },
  {
    key: "prices", label: "Price snapshots", endpoint: "/api/v1/price-snapshots/",
    description: "Time-bound fuel prices retained for historical and contractual accuracy.",
    columns: [{ key: "provider_name", label: "Provider" }, { key: "station", label: "Station" }, { key: "price_per_liter", label: "Price / litre", money: true }, { key: "effective_from", label: "Effective from", date: true }, { key: "effective_to", label: "Effective to", date: true }],
    fields: [provider, { name: "station", label: "Station", type: "searchable", endpoint: "/api/v1/stations/", labelKey: "name" }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "price_per_liter", label: "Price per litre", type: "money", required: true }, { name: "effective_from", label: "Effective from", type: "date", required: true }, { name: "effective_to", label: "Effective to", type: "date" }, { name: "reference_document", label: "Reference document" }, { name: "notes", label: "Notes", type: "textarea" }], canDelete: true,
  },
];

export default function FuelLedgerPage() {
  return <ApiWorkbench insights={[{ label: "Provider balances", endpoint: "/api/v1/providers/balances/", helper: "Live cash and credit positions", value: (data) => data.count ?? data.results?.length ?? (Array.isArray(data) ? data.length : "Ready") }]} title="Fuel control centre" subtitle="Route planning, provider money, truck balances, and the complete fuel ledger." icon={<IconFuel className="h-6 w-6" />} resources={resources} />;
}
