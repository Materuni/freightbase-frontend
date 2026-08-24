"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { IconLayers, IconTruck } from "@/components/icons";
import { directionLabel, formatDate } from "@/components/trips/formatters";
import type { Trip } from "@/components/trips/types";
import { formatClientName, toTitleCase } from "@/lib/textFormatting";

function directionWithTrucks(row: Trip) {
  const count = row.truck_count ?? 0;
  const truckLabel = count === 1 ? "1 truck" : `${count} trucks`;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-ink-800">
      <span>{directionLabel(row.direction)}</span>
      <span className="text-ink-300" aria-hidden>·</span>
      <span
        className="inline-flex items-center gap-1 tabular-nums text-ink-500"
        title={`${count} truck${count === 1 ? "" : "s"} assigned`}
      >
        <IconTruck className="h-3.5 w-3.5 shrink-0" />
        {truckLabel}
      </span>
    </span>
  );
}

export default function Trips() {
  return (
    <ResourcePage
      title="Trips"
      subtitle="Transportation jobs"
      endpoint="/api/v1/trips/"
      icon={<IconLayers className="h-5 w-5" />}
      createHref="/trips/create"
      search={{ placeholder: "Search by reference, origin, destination…" }}
      tabs={[
        { key: "all", label: "All" },
        { key: "planned", label: "Planned", filters: { trip_status: "planned" } },
        { key: "in_transit", label: "In Transit", filters: { trip_status: "in_transit" } },
        { key: "delivered", label: "Delivered", filters: { trip_status: "delivered" } },
        { key: "returning", label: "Returning", filters: { trip_status: "returning" } },
        { key: "completed", label: "Completed", filters: { trip_status: "completed" } },
        { key: "cancelled", label: "Cancelled", filters: { trip_status: "cancelled" } },
        { key: "go", label: "Go", filters: { direction: "go" } },
        { key: "return", label: "Return", filters: { direction: "return" } },
      ]}
      columns={[
        {
          key: "reference",
          label: "Trip",
          render: (r: Trip) => (
            <Link href={`/trips/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700">
              {r.reference}
            </Link>
          ),
        },
        {
          key: "client_name",
          label: "Client",
          render: (r: Trip) => formatClientName(r.client_name) || r.client_name || "—",
        },
        {
          key: "destination",
          label: "Destination",
          render: (r: Trip) => toTitleCase(r.destination) || "—",
        },
        {
          key: "trip_status",
          label: "Status",
          badge: true,
        },
        {
          key: "direction",
          label: "Direction",
          render: (r: Trip) => directionWithTrucks(r),
        },
        {
          key: "created_at",
          label: "Created",
          render: (r: Trip) => (
            <span className="whitespace-nowrap tabular-nums text-ink-500">
              {formatDate(r.created_at)}
            </span>
          ),
        },
      ]}
      formFields={[]}
    />
  );
}
