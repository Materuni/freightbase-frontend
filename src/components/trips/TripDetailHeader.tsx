"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { IconCalendar, IconCash, IconFuel, IconTruck } from "@/components/icons";
import { TripLifecycleActions } from "./TripLifecycleActions";
import type { Trip } from "./types";
import { directionLabel, formatDate } from "./formatters";
import type { DetailActionItem } from "@/lib/detailActions";
import { formatClientName, formatDisplayLabel } from "@/lib/textFormatting";

/* Header in the shape of the clearance file page (and Thosmamis' trip page):
   back link, "Trip 001/2026 · Client" as the title, a status pill, then a
   meta line with direction, route, trucks and departure. The lifecycle
   actions sit on the right. */

const STATUS_TONE: Record<string, string> = {
  planned: "bg-ink-100 text-ink-700 ring-ink-200",
  in_transit: "bg-brand-50 text-brand-700 ring-brand-100",
  delivered: "bg-success-50 text-success-700 ring-success-100",
  returning: "bg-accent-50 text-accent-700 ring-accent-100",
  completed: "bg-success-50 text-success-700 ring-success-100",
  cancelled: "bg-error-50 text-error-700 ring-error-100",
};

export function TripStatusPill({ status }: { status: string }) {
  const tone = STATUS_TONE[status] ?? "bg-brand-50 text-brand-700 ring-brand-100";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
      {formatDisplayLabel(status) || status.replace(/_/g, " ")}
    </span>
  );
}

function Meta({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-ink-600" title={label}>
      {icon && <span className="shrink-0 text-ink-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

const Dot = () => <span aria-hidden className="hidden h-1 w-1 shrink-0 rounded-full bg-ink-300 sm:inline-block" />;

/** The pages behind the Actions menu, with the words their back link and title use. */
const SUBPAGES = [
  { path: "finance", label: "Finance details", icon: <IconCash /> },
  { path: "fuel", label: "Fuel details", icon: <IconFuel /> },
  { path: "assignments", label: "Truck assignments", icon: <IconTruck /> },
] as const;

export function TripDetailHeader({
  trip,
  onUpdated,
}: {
  trip: Trip;
  onUpdated: (trip: Trip) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const base = `/trips/${trip.id}`;
  const sub = SUBPAGES.find((p) => pathname.startsWith(`${base}/${p.path}`));
  const client = formatClientName(trip.client_name) || trip.client_name;
  const menuItems: DetailActionItem[] = SUBPAGES
    .filter((p) => p !== sub)
    .map((p) => ({ id: p.path, label: p.label, icon: p.icon, onClick: () => router.push(`${base}/${p.path}`) }));
  if (sub) menuItems.unshift({ id: "overview", label: "Trip overview", icon: <IconCalendar />, onClick: () => router.push(base) });

  return (
    <div className="border-b border-ink-200 pb-5">
      <Link href={sub ? base : "/trips"} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 transition hover:text-ink-800">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        {sub ? `Back to trip ${trip.reference}` : "Back to trips"}
      </Link>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-2xl font-bold text-ink-900">
            <span className="whitespace-nowrap">{sub ? `${sub.label} · ` : ""}Trip {trip.reference}</span>
            {client && (
              <>
                <span aria-hidden className="font-normal text-ink-300">·</span>
                {trip.client ? (
                  <Link href={`/clients/${trip.client}`} className="min-w-0 break-words text-brand-700 hover:text-brand-600">{client}</Link>
                ) : (
                  <span className="min-w-0 break-words text-brand-700">{client}</span>
                )}
              </>
            )}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <TripStatusPill status={trip.trip_status} />
            <Dot />
            <Meta label="Direction">
              <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700">{directionLabel(trip.direction)}</span>
            </Meta>
            {trip.departure_date && (
              <>
                <Dot />
                <Meta icon={<IconCalendar />} label="Departure">Departs {formatDate(trip.departure_date)}</Meta>
              </>
            )}
          </div>
        </div>
        <div className="shrink-0">
          <TripLifecycleActions trip={trip} onUpdated={onUpdated} menuItems={menuItems} />
        </div>
      </div>
    </div>
  );
}
