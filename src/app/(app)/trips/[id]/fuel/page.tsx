"use client";
import { TripFuelTab } from "@/components/trips/TripFuelTab";
import { useTripDetail } from "@/components/trips/TripDetailContext";

export default function TripFuelPage() {
  const { trip, assignments } = useTripDetail();
  return <TripFuelTab trip={trip} assignments={assignments} />;
}
