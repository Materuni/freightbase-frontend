"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PageLoader } from "@/components/primitives";
import { TruckAssignmentDetail } from "@/components/trips/TruckAssignmentDetail";
import { useTripDetail } from "@/components/trips/TripDetailContext";

export default function TripAssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { trip, assignments, assignmentsLoading, reloadAssignments } = useTripDetail();
  const assignment = assignments.find((a) => a.id === assignmentId);

  if (assignmentsLoading && !assignment) return <PageLoader />;

  if (!assignment) {
    return (
      <div>
        <Link href={`/trips/${trip.id}/assignments`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Assignments
        </Link>
        <p className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
          This truck assignment could not be found on this trip.
        </p>
      </div>
    );
  }

  return (
    <TruckAssignmentDetail
      trip={trip}
      assignment={assignment}
      assignments={assignments}
      onUpdated={reloadAssignments}
    />
  );
}
