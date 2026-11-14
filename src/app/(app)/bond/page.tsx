"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { NumberedCell } from "@/components/NumberedCell";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconShield } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";

export default function BondFiles() {
  const { data, loading } = useAnalytics();

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm text-ink-500">
          <IconShield className="h-4 w-4 text-brand-500" />
          Cargo moving under customs bond, before duty is settled.
        </p>
        <Link href="/bond/accounts" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          Manage bond accounts →
        </Link>
      </div>
      <ResourcePage
        title="In-bond files" subtitle="Bonded shipments in transit"
        endpoint="/api/v1/in-bond-files/"
        persistKey="shehena.bond.filters.v1"
        icon={<IconShield className="h-5 w-5" />}
        analytics={
          <FeatureAnalytics
            loading={loading}
            tiles={data ? [
              { label: "Total bond files", value: data.kpis.bond_files },
              { label: "Still open", value: data.kpis.bond_files_open, tone: "accent" },
              { label: "Chassis released", value: `${data.kpis.chassis_released}/${data.kpis.chassis_units}`, tone: "brand" },
              { label: "Chassis exited", value: data.kpis.chassis_exited, tone: "success" },
            ] : []}
            breakdown={data ? { title: "By close status", centerLabel: "files", data: data.bond_close_status } : undefined}
          />
        }
        search={{ placeholder: "Search by reference, B/L, TANSAD number…" }}
        tabs={[
          { key: "all", label: "All" },
          { key: "pending", label: "Pending", filters: { close_status: "pending" } },
          { key: "closed", label: "Closed", filters: { close_status: "closed" } },
        ]}
        quickFilters={[
          { name: "location", label: "Location", options: [
            { value: "mikwambe", label: "Mikwambe" }, { value: "kurasini", label: "Kurasini" }, { value: "both", label: "Both" }] },
        ]}
        columns={[
          // Bond number with the client beneath, like the clearance and trips lists.
          { key: "reference_number", label: "Bond file", render: (r) => (
            <NumberedCell href={`/bond/${r.id}`} number={r.reference_number} client={r.client_name} icon={<IconShield />} />
          ) },
          { key: "bl_number", label: "BL" },
          { key: "close_status", label: "Status", badge: true },
          { key: "chassis_count", label: "Chassis" },
          { key: "created_at", label: "Created", render: (r) => r.created_at ? <span className="font-medium tabular-nums text-ink-800">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</span> : "—" },
        ]}
        formFields={[
          { name: "client", label: "Client", type: "select", required: true,
            optionsFrom: { endpoint: "/api/v1/clients/", labelKey: "name", formatLabel: formatClientName } },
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
