"use client";
import { TripFinanceTab } from "@/components/trips/TripFinanceTab";
import { useTripDetail } from "@/components/trips/TripDetailContext";
import { useTripFinancialSummary } from "@/components/trips/useTripFinancialSummary";

export default function TripFinancePage() {
  const { trip, assignments } = useTripDetail();
  const { summary, loading: summaryLoading, reload } = useTripFinancialSummary(trip.id);

  return (
    <TripFinanceTab
      trip={trip}
      assignments={assignments}
      summary={summary}
      summaryLoading={summaryLoading}
      onFinanceChanged={reload}
    />
  );
}
