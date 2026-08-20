"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, Badge, Spinner } from "@/components/primitives";
import { DetailTabs } from "@/components/DetailTabs";
import { IconLayers } from "@/components/icons";
import { TripOverviewTab } from "@/components/trips/TripOverviewTab";
import { TruckAssignmentTable } from "@/components/trips/TruckAssignmentTable";
import { TripFinanceTab } from "@/components/trips/TripFinanceTab";
import { TripFuelTab } from "@/components/trips/TripFuelTab";
import type { Trip, TruckAssignment } from "@/components/trips/types";

export default function TripDetail() {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [assignments, setAssignments] = useState<TruckAssignment[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  const loadTrip = useCallback(() => {
    if (!id) return;
    setLoading(true);
    api.get(`/api/v1/trips/${id}/`)
      .then((r) => setTrip(r.data))
      .catch(() => setTrip(null))
      .finally(() => setLoading(false));
  }, [id]);

  const loadAssignments = useCallback(() => {
    if (!id) return;
    setAssignmentsLoading(true);
    api.get(`/api/v1/truck-assignments/?trip=${id}`)
      .then((r) => setAssignments(r.data.results ?? r.data))
      .catch(() => setAssignments([]))
      .finally(() => setAssignmentsLoading(false));
  }, [id]);

  useEffect(() => {
    loadTrip();
    loadAssignments();
  }, [loadTrip, loadAssignments]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner className="h-8 w-8 text-brand-500" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div>
        <Link href="/trips" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Trips</Link>
        <Card className="mt-4 p-6">
          <p className="text-sm text-error-700">This trip could not be found.</p>
        </Card>
      </div>
    );
  }

  const canEditAssignments = trip.trip_status === "planned";

  return (
    <div>
      <Link href="/trips" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Trips</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconLayers className="h-3.5 w-3.5 text-brand-500" /> Trip
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{trip.reference}</div>
            <div className="mt-1 text-sm text-ink-500">{trip.client_name}</div>
          </div>
          <Badge value={trip.trip_status} />
        </div>
      </Card>

      <DetailTabs
        defaultTab="overview"
        tabs={[
          {
            key: "overview",
            label: "Overview",
            render: () => <TripOverviewTab trip={trip} onUpdated={setTrip} />,
          },
          {
            key: "assignments",
            label: `Assignments (${assignments.length})`,
            render: () => (
              <TruckAssignmentTable
                tripId={trip.id}
                currency={trip.currency}
                canEdit={canEditAssignments}
                assignments={assignments}
                loading={assignmentsLoading}
                onRefresh={loadAssignments}
              />
            ),
          },
          {
            key: "finance",
            label: "Finance",
            render: () => <TripFinanceTab trip={trip} assignments={assignments} />,
          },
          {
            key: "fuel",
            label: "Fuel",
            render: () => <TripFuelTab trip={trip} />,
          },
        ]}
      />
    </div>
  );
}
