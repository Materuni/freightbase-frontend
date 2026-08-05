"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { IconShield } from "@/components/icons";

export default function BondFiles() {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm text-ink-500">
          <IconShield className="h-4 w-4 text-brand-500" />
          Cargo moving under customs bond, before duty is settled.
        </p>
        <Link href="/bond/accounts" className="text-sm font-semibold text-brand-600 hover:underline">
          Manage bond accounts →
        </Link>
      </div>
      <ResourcePage
        title="In-bond files" subtitle="Bonded shipments in transit"
        endpoint="/api/v1/in-bond-files/"
        columns={[
          { key: "reference_number", label: "Reference", render: (r) => (
            <Link href={`/bond/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.reference_number}</Link>
          ) },
          { key: "client_name", label: "Client" },
          { key: "bl_number", label: "B/L number" },
          { key: "number_of_units", label: "Units" },
          { key: "chassis_count", label: "Chassis" },
          { key: "released_count", label: "Released" },
          { key: "exited_count", label: "Exited" },
          { key: "close_status", label: "Status", badge: true },
        ]}
        formFields={[
          { name: "client", label: "Client", type: "select", required: true,
            optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name" } },
          { name: "bond_account", label: "Bond account", type: "select",
            optionsFrom: { endpoint: "/api/v1/bond-accounts/", labelKey: "account_number" } },
          { name: "bl_number", label: "B/L number" },
          { name: "tansad_number", label: "TANSAD number" },
          { name: "pad_number", label: "PAD number" },
          { name: "number_of_units", label: "Number of units", type: "number" },
          { name: "location", label: "Location", type: "select", options: [
            { value: "mikwambe", label: "Mikwambe" }, { value: "kurasini", label: "Kurasini" }, { value: "both", label: "Both" },
          ] },
        ]}
      />
    </div>
  );
}
