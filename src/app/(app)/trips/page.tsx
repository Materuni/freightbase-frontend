"use client";
import { ResourcePage } from "@/components/ResourcePage";
import { NumberedCell } from "@/components/NumberedCell";
import { IconLayers } from "@/components/icons";
import { directionLabel, formatDate } from "@/components/trips/formatters";
import { TruckCount } from "@/components/trips/TruckCount";
import type { Trip } from "@/components/trips/types";
import { formatClientName, toClientSelectOption, toTitleCase } from "@/lib/textFormatting";

// The trip's own year (the "2026" of 001/2026), newest first.
const tripYearOptions = Array.from({ length: 5 }, (_, i) => {
  const year = String(new Date().getFullYear() - i);
  return { value: year, label: year };
});

export default function Trips() {
  return (
    <ResourcePage
      title="Trips"
      subtitle="Transportation jobs"
      endpoint="/api/v1/trips/"
      icon={<IconLayers className="h-5 w-5" />}
      createHref="/trips/create" //I want to pass a custom label to use Create Trip instead of + New
      createLabel="Create Trip"
      persistKey="shehena.trips.filters.v1"
      search={{ placeholder: "Search trip number (001/2026), origin, destination…" }}
      tabs={[
        { key: "all", label: "All" },
        { key: "planned", label: "Planned", filters: { trip_status: "planned" } },
        { key: "in_transit", label: "In Transit", filters: { trip_status: "in_transit" } },
        { key: "completed", label: "Completed", filters: { trip_status: "completed" } },
        { key: "cancelled", label: "Cancelled", filters: { trip_status: "cancelled" } },
        { key: "go", label: "Go", filters: { direction: "go" } },
        { key: "return", label: "Return", filters: { direction: "return" } },
      ]}
      quickFilters={[
        { type: "text", name: "reference", label: "Trip number", placeholder: "e.g. 001/2026" },
        { type: "select", name: "trip_year", label: "Year", options: tripYearOptions },
        {
          type: "searchable", name: "client", label: "Client", placeholder: "Type a client name…",
          endpoint: "/api/v1/clients/", minSearchLength: 1, formatLabel: formatClientName,
          mapItem: (c: { id: string; name: string; email?: string | null }) => toClientSelectOption(c),
        },
        { type: "text", name: "destination", label: "Destination", placeholder: "Search destination…" },
        {
          type: "searchable", name: "vehicle", label: "Vehicle", placeholder: "Type a plate or name…",
          endpoint: "/api/v1/vehicles/", minSearchLength: 1,
          mapItem: (v: { id: string; name: string; plate_number?: string }) => ({
            value: v.id, label: v.plate_number ? `${v.name} (${v.plate_number})` : v.name,
          }),
        },
        { type: "select", name: "direction", label: "Direction", options: [
          { value: "go", label: "Go" }, { value: "return", label: "Return" },
        ] },
        { type: "select", name: "trip_status", label: "Trip status", options: [
          { value: "planned", label: "Planned" }, { value: "in_transit", label: "In transit" },
          { value: "delivered", label: "Delivered" }, { value: "returning", label: "Returning" },
          { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" },
        ] },
        { type: "dates", afterName: "created_date_after", beforeName: "created_date_before", label: "Date created" },
      ]}
      columns={[
        {
          key: "reference",
          label: "Trip",
          // Same shape as the clearance list: the trip number on one line,
          // the client beneath it. The client has no column of its own.
          render: (r: Trip) => (
            <NumberedCell href={`/trips/${r.id}`} number={r.reference} client={r.client_name} icon={<IconLayers />} />
          ),
        },
        {
          key: "destination",
          label: "Destination",
          render: (r: Trip) => toTitleCase(r.destination) || "—",
        },
        {
          key: "direction",
          label: "Direction",
          render: (r: Trip) => <span className="whitespace-nowrap text-ink-800">{directionLabel(r.direction)}</span>,
        },
        {
          key: "truck_count",
          label: "Trucks",
          render: (r: Trip) => <TruckCount count={r.truck_count ?? 0} names={r.truck_names} />,
        },
        {
          key: "trip_status",
          label: "Status",
          badge: true,
        },
        {
          key: "created_at",
          label: "Created",
          render: (r: Trip) => (
            <span className="whitespace-nowrap font-medium tabular-nums text-ink-800">
              {formatDate(r.created_at)}
            </span>
          ),
        },
      ]}
      formFields={[]}
    />
  );
}
