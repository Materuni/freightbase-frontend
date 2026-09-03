"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import type { Trip, TruckAssignment } from "./types";

interface TripDetailContextValue {
  trip: Trip;
  setTrip: (trip: Trip) => void;
  assignments: TruckAssignment[];
  assignmentsLoading: boolean;
  reloadTrip: () => void;
  reloadAssignments: () => void;
}

const TripDetailContext = createContext<TripDetailContextValue | null>(null);

export function TripDetailProvider({
  trip,
  setTrip,
  assignments,
  assignmentsLoading,
  reloadTrip,
  reloadAssignments,
  children,
}: TripDetailContextValue & { children: ReactNode }) {
  const value = useMemo(
    () => ({ trip, setTrip, assignments, assignmentsLoading, reloadTrip, reloadAssignments }),
    [trip, setTrip, assignments, assignmentsLoading, reloadTrip, reloadAssignments],
  );
  return <TripDetailContext.Provider value={value}>{children}</TripDetailContext.Provider>;
}

export function useTripDetail() {
  const ctx = useContext(TripDetailContext);
  if (!ctx) throw new Error("useTripDetail must be used within TripDetailProvider");
  return ctx;
}

export function useTripDetailLoader(id: string | undefined) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [assignments, setAssignments] = useState<TruckAssignment[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  const reloadTrip = useCallback(() => {
    if (!id) return;
    api.get(`/api/v1/trips/${id}/`)
      .then((r) => setTrip(r.data))
      .catch(() => setTrip(null))
      .finally(() => setLoading(false));
  }, [id]);

  const reloadAssignments = useCallback(() => {
    if (!id) return;
    setAssignmentsLoading(true);
    api.get(`/api/v1/truck-assignments/?trip=${id}`)
      .then((r) => setAssignments(apiList(r.data)))
      .catch(() => setAssignments([]))
      .finally(() => setAssignmentsLoading(false));
  }, [id]);

  useEffect(() => {
    reloadTrip();
    reloadAssignments();
  }, [reloadTrip, reloadAssignments]);

  return { trip, setTrip, assignments, assignmentsLoading, loading, reloadTrip, reloadAssignments };
}
