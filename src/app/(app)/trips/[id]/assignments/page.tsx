"use client";
import { TruckAssignmentTable } from "@/components/trips/TruckAssignmentTable";
import { useTripDetail } from "@/components/trips/TripDetailContext";

export default function TripAssignmentsPage() {
  const { trip, assignments, assignmentsLoading, reloadAssignments } = useTripDetail();

  return (
    <TruckAssignmentTable
      tripId={trip.id}
      currency={trip.currency}
      canEdit={trip.trip_status === "planned"}
      assignments={assignments}
      loading={assignmentsLoading}
      onRefresh={reloadAssignments}
    />
  );
}
