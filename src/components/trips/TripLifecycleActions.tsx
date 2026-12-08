"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, TextArea } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import type { Trip } from "./types";
import { ActionsMenu } from "@/components/DetailActions";
import type { DetailActionItem } from "@/lib/detailActions";
import { lifecycleActions, lifecycleActionLabel } from "./formatters";

interface TripLifecycleActionsProps {
  trip: Trip;
  onUpdated: (trip: Trip) => void;
  /** Secondary items for the Actions menu (Finance, Fuel, Trucks…); Cancel trip is added last. */
  menuItems?: DetailActionItem[];
}

export function TripLifecycleActions({ trip, onUpdated, menuItems = [] }: TripLifecycleActionsProps) {
  const isOwnerOrHOD = usePermissions((s) => s.isOwnerOrHOD);
  const actions = lifecycleActions(trip).filter((a) => a !== "cancel" || isOwnerOrHOD);

  const [pending, setPending] = useState<ReturnType<typeof lifecycleActions>[number] | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [forceComplete, setForceComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fuelGateError, setFuelGateError] = useState<string | null>(null);


  async function runTransition(action: ReturnType<typeof lifecycleActions>[number]) {
    setBusy(true);
    setError(null);
    try {
      let body: Record<string, unknown> | undefined;
      if (action === "cancel") body = { reason: cancelReason.trim() };
      if (action === "complete" && forceComplete) {
        body = { force_complete: true, override_reason: overrideReason.trim() };
      }
      const { data } = await api.post(`/api/v1/trips/${trip.id}/${action === "return" ? "return" : action}/`, body ?? {});
      onUpdated(data);
      setPending(null);
      setCancelReason("");
      setOverrideReason("");
      setForceComplete(false);
      setFuelGateError(null);
    } catch (err: any) {
      const detail = err.response?.data?.detail ?? "Action failed.";
      if (action === "complete" && typeof detail === "string" && detail.includes("fuel")) {
        setFuelGateError(detail);
        setForceComplete(true);
      } else {
        setError(typeof detail === "string" ? detail : "Action failed.");
      }
    } finally {
      setBusy(false);
    }
  }

  function openAction(action: ReturnType<typeof lifecycleActions>[number]) {
    setPending(action);
    setError(null);
    setFuelGateError(null);
    setForceComplete(false);
    setOverrideReason("");
    setCancelReason("");
  }

  return (
    <>
      {/* As on Thosmamis: the next status step stays visible, everything else
          (pages, cancel) sits in the Actions menu. */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {actions.filter((a) => a !== "cancel").map((action) => (
          <Button
            key={action}
            // Each next status step (start, mark delivered, complete) is the page's primary action.
            variant="primary"
            onClick={() => openAction(action)}
          >
            {lifecycleActionLabel(action)}
          </Button>
        ))}
        <ActionsMenu
          items={[
            ...menuItems,
            ...(actions.includes("cancel")
              ? [{ id: "cancel", label: "Cancel trip", destructive: true, onClick: () => openAction("cancel") }]
              : []),
          ]}
        />
      </div>

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending ? lifecycleActionLabel(pending) : ""}
        subtitle={trip.reference}
        tone={pending === "cancel" ? "danger" : "default"}
      >
        {pending === "cancel" && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-600">
              This stops the trip. Trucks are released and the trip cannot continue from this state.
            </p>
            <TextArea
              label="Cancellation reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              placeholder="Why is this trip being cancelled?"
            />
            <ModalQuestion tone="danger">Cancel trip {trip.reference}? This cannot be undone.</ModalQuestion>
          </div>
        )}

        {pending === "complete" && fuelGateError && (
          <div className="space-y-4">
            <p className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">{fuelGateError}</p>
            <TextArea
              label="Override reason *"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              rows={3}
              placeholder="Explain why fuel records are incomplete…"
            />
            <ModalQuestion>Complete this trip anyway, overriding the fuel check?</ModalQuestion>
          </div>
        )}

        {pending && pending !== "cancel" && !(pending === "complete" && fuelGateError) && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-600">
              {pending === "start" && "This marks the trip in transit and attributes carry-over fuel balances to the assigned trucks."}
              {pending === "deliver" && "Confirm that cargo has been delivered at the destination."}
              {pending === "return" && "Mark the trip as returning — trucks re-enter in-transit for the return leg."}
              {pending === "complete" && "Close out the trip and release truck assignments back to the pool."}
            </p>
            <ModalQuestion>
              {pending === "start" && `Start trip ${trip.reference} and mark it in transit?`}
              {pending === "deliver" && `Mark ${trip.reference} as delivered?`}
              {pending === "return" && `Mark ${trip.reference} as returning?`}
              {pending === "complete" && `Complete trip ${trip.reference} and release the trucks?`}
            </ModalQuestion>
          </div>
        )}

        {error && <p className="mt-3 text-sm text-error-600">{error}</p>}

        <ModalActions>
          <Button type="button" variant="ghost" onClick={() => setPending(null)}>Back</Button>
          <Button
            type="button"
            variant={pending === "cancel" ? "danger" : "primary"}
            loading={busy}
            disabled={pending === "complete" && forceComplete && !overrideReason.trim()}
            onClick={() => pending && runTransition(pending)}
          >
            {pending === "cancel" ? "Cancel trip" : "Confirm"}
          </Button>
        </ModalActions>
      </Modal>
    </>
  );
}
