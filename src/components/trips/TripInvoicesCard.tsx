"use client";
import { InvoicesPaymentsCard } from "@/components/billing/InvoicesPaymentsCard";

/** The trip's invoice and the money received on it (Thosmamis TripInvoicesCard). */
export function TripInvoicesCard({ tripId, refreshKey, agreed, agreedNote, client }: {
  tripId: string;
  refreshKey?: unknown;
  /** Quotation plus additional charges, in the trip's currency. */
  agreed: { amount: number; currency: string };
  agreedNote?: string;
  client: { id: string; name: string };
}) {
  return <InvoicesPaymentsCard kind="transport" sourceId={tripId} refreshKey={refreshKey} agreed={agreed} agreedNote={agreedNote} client={client} />;
}
