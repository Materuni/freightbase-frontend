"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageLoader } from "@/components/primitives";
import { TripDetailHeader } from "@/components/trips/TripDetailHeader";
import { TripDetailProvider, useTripDetailLoader } from "@/components/trips/TripDetailContext";

export default function TripDetailLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const { trip, setTrip, assignments, assignmentsLoading, loading, reloadTrip, reloadAssignments } =
    useTripDetailLoader(id);

  if (loading) return <PageLoader />;

  if (!trip) {
    return (
      <div>
        <Link href="/trips" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Trips</Link>
        <p className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
          This trip could not be found.
        </p>
      </div>
    );
  }

  return (
    <TripDetailProvider
      trip={trip}
      setTrip={setTrip}
      assignments={assignments}
      assignmentsLoading={assignmentsLoading}
      reloadTrip={reloadTrip}
      reloadAssignments={reloadAssignments}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <TripDetailHeader trip={trip} onUpdated={setTrip} />
        {children}
      </div>
    </TripDetailProvider>
  );
}
