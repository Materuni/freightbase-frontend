"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ResourcePage } from "@/components/ResourcePage";
import { IconFuel } from "@/components/icons";
import { formatDate } from "@/components/trips/formatters";
import { FuelStatusPill, ORDER_TYPES, ORDER_TYPE_OPTIONS, currentLiters, fuelMoney, fuelPurpose, litres } from "@/components/fuel/format";
import type { FuelOrderRow } from "@/components/fuel/types";

/* Fuel orders, in the columns of Thosmamis' list: what the fuel is for (trip,
   clearance file or office, with the client beneath), the provider with the
   order number, the truck, litres, cost, status and date. */

function FuelForCell({ row }: { row: FuelOrderRow }) {
  const type = ORDER_TYPES[row.order_source] ?? ORDER_TYPES.cargo;
  const p = fuelPurpose(row);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full [&>svg]:h-4 [&>svg]:w-4 ${type.tone}`}
        title={type.label}
        aria-label={type.label}
      >
        {type.icon}
      </span>
      <div className="min-w-0 max-w-[220px]">
        <Link href={`/fuel/${row.id}`} className="block truncate text-sm font-semibold tabular-nums text-ink-900 hover:text-brand-600" title={[p.ref, p.sub].filter(Boolean).join(" · ")}>
          {p.ref}
        </Link>
        {p.sub ? <span className="block truncate text-xs text-ink-500" title={p.sub}>{p.sub}</span> : null}
      </div>
    </div>
  );
}

export default function FuelOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Old menu links open the create form with ?action=create.
  useEffect(() => {
    if (searchParams.get("action") === "create") router.replace("/fuel/create");
  }, [searchParams, router]);

  return (
    <ResourcePage
      title="Fuel orders"
      subtitle="Open an order to approve, issue or cancel it"
      endpoint="/api/v1/fuel-orders/"
      icon={<IconFuel className="h-5 w-5" />}
      createHref="/fuel/create"
      createLabel="Create order"
      persistKey="shehena.fuel.filters.v1"
      search={{ placeholder: "Search trip, file, client, truck, provider, order no…" }}
      tabs={[
        { key: "all", label: "All orders" },
        { key: "mine", label: "Awaiting my approval", filters: { awaiting_me: "true" } },
        { key: "pending", label: "Pending", filters: { order_status: "pending" } },
        { key: "approved", label: "Approved", filters: { order_status: "approved" } },
        { key: "issued", label: "Paid", filters: { order_status: "issued" } },
        { key: "rejected", label: "Rejected", filters: { order_status: "rejected" } },
        { key: "cancelled", label: "Cancelled", filters: { order_status: "cancelled" } },
      ]}
      quickFilters={[
        { type: "select", name: "order_source", label: "Order type", options: ORDER_TYPE_OPTIONS },
        {
          type: "searchable", name: "provider", label: "Provider", placeholder: "Type a provider name…",
          endpoint: "/api/v1/providers/", minSearchLength: 0,
          mapItem: (p: { id: string; name: string }) => ({ value: p.id, label: p.name }),
        },
        {
          type: "searchable", name: "trip", label: "Trip", placeholder: "e.g. 046/2026",
          endpoint: "/api/v1/trips/", minSearchLength: 1,
          mapItem: (t: { id: string; reference: string; client_name?: string }) => ({
            value: t.id, label: t.reference, description: t.client_name,
          }),
        },
        {
          type: "searchable", name: "clearance_file", label: "Clearance file", placeholder: "e.g. 012/2026",
          endpoint: "/api/v1/clearance-files/", minSearchLength: 1,
          mapItem: (f: { id: string; file_ref: string; client_name?: string }) => ({
            value: f.id, label: f.file_ref, description: f.client_name,
          }),
        },
        { type: "select", name: "payment_type", label: "Payment", options: [
          { value: "deposit", label: "From deposit" }, { value: "credit", label: "On credit" },
        ] },
        { type: "dates", afterName: "created_after", beforeName: "created_before", label: "Date created" },
        { type: "dates", afterName: "issued_after", beforeName: "issued_before", label: "Date paid" },
      ]}
      columns={[
        { key: "fuel_for", label: "Fuel for", render: (r: FuelOrderRow) => <FuelForCell row={r} /> },
        {
          key: "provider_name",
          label: "Provider",
          render: (r: FuelOrderRow) => (
            <div className="min-w-0 max-w-[14rem]">
              <span className="block truncate text-sm text-ink-900" title={r.provider_name ?? undefined}>{r.provider_name || "—"}</span>
              <span className="block text-xs tabular-nums text-ink-500">{r.order_number}</span>
            </div>
          ),
        },
        {
          key: "trucks",
          label: "Trucks",
          // One line: the first plate, then "+N" for the rest (all of them on hover),
          // so every row keeps the same height -- as on Thosmamis.
          render: (r: FuelOrderRow) => {
            const plates = r.truck_plates?.length ? r.truck_plates
              : r.order_source === "office" && r.office_asset_plate ? [r.office_asset_plate] : [];
            if (!plates.length) return <span className="text-ink-400">—</span>;
            const more = plates.length - 1;
            return (
              <div className="flex min-w-0 max-w-[12rem] items-center text-sm text-ink-800" title={plates.join(", ")}>
                <span className="truncate">{plates[0]}</span>
                {more > 0 ? <span className="ml-1.5 shrink-0 rounded-full bg-ink-100 px-1.5 text-xs text-ink-600">+{more}</span> : null}
              </div>
            );
          },
        },
        {
          key: "liters",
          label: "Litres",
          render: (r: FuelOrderRow) => <span className="whitespace-nowrap tabular-nums text-ink-900">{litres(currentLiters(r))}</span>,
        },
        {
          key: "total_cost",
          label: "Cost",
          render: (r: FuelOrderRow) => (
            <span className="whitespace-nowrap font-medium tabular-nums text-ink-900">
              {Number(r.total_cost) > 0 ? fuelMoney(r.total_cost, r.currency) : "—"}
            </span>
          ),
        },
        { key: "order_status", label: "Status", render: (r: FuelOrderRow) => <FuelStatusPill status={r.order_status} /> },
        {
          key: "created_at",
          label: "Created",
          render: (r: FuelOrderRow) => <span className="whitespace-nowrap tabular-nums text-ink-800">{formatDate(r.created_at)}</span>,
        },
      ]}
      formFields={[]}
    />
  );
}
