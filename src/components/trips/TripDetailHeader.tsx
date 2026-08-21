"use client";
import Link from "next/link";
import { Badge } from "@/components/primitives";
import { TripLifecycleActions } from "./TripLifecycleActions";
import type { Trip } from "./types";
import { formatClientName } from "@/lib/textFormatting";

export function TripDetailHeader({
  trip,
  onUpdated,
}: {
  trip: Trip;
  onUpdated: (trip: Trip) => void;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-ink-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-ink-900">{trip.reference}</h1>
          <Badge value={trip.trip_status} />
        </div>
        {trip.client && (
          <Link
            href={`/clients/${trip.client}`}
            className="mt-1 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            {formatClientName(trip.client_name) || trip.client_name}
          </Link>
        )}
        {!trip.client && trip.client_name && (
          <p className="mt-1 text-sm text-ink-500">{formatClientName(trip.client_name) || trip.client_name}</p>
        )}
      </div>
      <div className="shrink-0">
        <TripLifecycleActions trip={trip} onUpdated={onUpdated} />
      </div>
    </div>
  );
}
