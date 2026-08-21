"use client";
import { TripOverviewTab } from "@/components/trips/TripOverviewTab";
import { useTripDetail } from "@/components/trips/TripDetailContext";
import { useTripFinancialSummary } from "@/components/trips/useTripFinancialSummary";

export default function TripOverviewPage() {
  const { trip, assignments } = useTripDetail();
  const { summary, loading: summaryLoading } = useTripFinancialSummary(trip.id);

  return (
    <TripOverviewTab
      trip={trip}
      assignments={assignments}
      summary={summary}
      summaryLoading={summaryLoading}
    />
  );
}
