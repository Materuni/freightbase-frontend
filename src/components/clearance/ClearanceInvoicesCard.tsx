"use client";
import { InvoicesPaymentsCard } from "@/components/billing/InvoicesPaymentsCard";

/** The file's invoice and the money received on it (Thosmamis Invoice & Payments). */
export function ClearanceInvoicesCard({ fileId, refreshKey, agreed, client }: {
  fileId: string;
  refreshKey?: unknown;
  /** quote + agency fee + debt note, in the file's currency. */
  agreed: { amount: number; currency: string };
  client: { id: string; name: string };
}) {
  return <InvoicesPaymentsCard kind="clearance" sourceId={fileId} refreshKey={refreshKey} agreed={agreed} client={client} />;
}
