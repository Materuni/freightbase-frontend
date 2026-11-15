"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button, PageLoader } from "@/components/primitives";
import { ActionsMenu } from "@/components/DetailActions";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconFuel, IconRevenue } from "@/components/icons";
import { TripDetailSection as Card } from "@/components/trips/TripDetailSection";
import { formatDate, formatDateTime } from "@/components/trips/formatters";
import { FuelOrderActionModal, type FuelAction } from "@/components/fuel/FuelOrderActions";
import { ORDER_TYPES, PAYMENT_TYPE_LABEL, fuelMoney, fuelNum, fuelPurpose, litres } from "@/components/fuel/format";
import type { FuelOrderRow } from "@/components/fuel/types";
import type { DetailActionItem } from "@/lib/detailActions";

/* Fuel order details, after Thosmamis' page: Order information, Fuel
   details, what the fuel is for, Financial information, a Reference
   sidebar, then the approval steps and documents. Cards in the clearance
   file style. Actions follow the order's state: approve / reject while
   pending, issue once approved, cancel from the Actions menu. */

const STATUS_PILL: Record<string, string> = {
  pending: "bg-warning-100 text-warning-700 ring-transparent",
  requested: "bg-warning-100 text-warning-700 ring-transparent",
  approved: "bg-blue-100 text-blue-700 ring-transparent",
  issued: "bg-success-100 text-success-700 ring-transparent",
  rejected: "bg-error-100 text-error-700 ring-transparent",
  cancelled: "bg-error-100 text-error-700 ring-transparent",
};
const STATUS_WORD: Record<string, string> = {
  pending: "Pending", requested: "Pending", approved: "Approved", issued: "Paid", rejected: "Rejected", cancelled: "Cancelled",
};

function Info({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-sm font-medium text-ink-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink-900">{children}</dd>
    </div>
  );
}

function Big({ label, value, tone = "text-ink-900", hint }: { label: string; value: ReactNode; tone?: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm font-medium text-ink-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-500">{hint}</p> : null}
    </div>
  );
}

export default function FuelOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<FuelOrderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<FuelAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    return api.get(`/api/v1/fuel-orders/${id}/`)
      .then((r) => { setOrder(r.data); setError(null); })
      .catch((e) => setError(e.response?.status === 404 ? "This fuel order could not be found." : "Failed to load this fuel order."))
      .finally(() => setLoading(false));
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <PageLoader />;
  if (!order) {
    return (
      <div>
        <Link href="/fuel" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Fuel orders</Link>
        <p className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>
      </div>
    );
  }

  const type = ORDER_TYPES[order.order_source] ?? ORDER_TYPES.cargo;
  const purpose = fuelPurpose(order);
  const status = order.order_status;
  const canCancel = order.can_manage && (status === "pending" || status === "approved");
  const canIssue = order.can_manage && status === "approved";
  const rejection = status === "rejected" ? order.approvals.find((a) => a.status === "rejected") : undefined;

  const cur = order.currency || "TZS";
  const price = fuelNum(order.unit_price);
  const estimate = fuelNum(order.liters_approved ?? order.liters_requested) * price;
  const actual = status === "issued" ? fuelNum(order.total_cost) : null;
  const cash = order.provider_cash_balance != null ? fuelNum(order.provider_cash_balance) : null;
  const owed = order.provider_amount_owed != null ? fuelNum(order.provider_amount_owed) : null;

  const menu: DetailActionItem[] = [
    ...(purpose.href ? [{ id: "open", label: order.order_source === "clearance" ? "Open clearance file" : "Open trip", onClick: () => router.push(purpose.href!) }] : []),
    ...(order.trip ? [{ id: "trip-fuel", label: "Trip fuel details", onClick: () => router.push(`/trips/${order.trip}/fuel`) }] : []),
    ...(canCancel ? [{ id: "cancel", label: "Cancel order", destructive: true, onClick: () => setAction("cancel") }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* ── Header ───────────────────────────────────────────── */}
      <div className="border-b border-ink-200 pb-5">
        <Link href="/fuel" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 transition hover:text-ink-800">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to fuel orders
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-2xl font-bold text-ink-900">
              <span className="whitespace-nowrap">Fuel order {order.order_number}</span>
              {purpose.ref && order.order_source !== "office" ? (
                <>
                  <span aria-hidden className="font-normal text-ink-300">·</span>
                  {purpose.href
                    ? <Link href={purpose.href} className="text-brand-700 hover:text-brand-600">{purpose.ref}</Link>
                    : <span className="text-brand-700">{purpose.ref}</span>}
                </>
              ) : null}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-600">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_PILL[status] ?? STATUS_PILL.pending}`}>
                {STATUS_WORD[status] ?? status}
                {status === "pending" && order.next_approval_level && order.required_approval_levels > 1
                  ? <span className="font-medium opacity-80">· level {order.next_approval_level} of {order.required_approval_levels}</span> : null}
              </span>
              <span aria-hidden className="hidden h-1 w-1 rounded-full bg-ink-300 sm:inline-block" />
              <span className="inline-flex items-center gap-1.5">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full [&>svg]:h-3 [&>svg]:w-3 ${type.tone}`}>{type.icon}</span>
                {type.label}
              </span>
              {purpose.sub ? (
                <>
                  <span aria-hidden className="hidden h-1 w-1 rounded-full bg-ink-300 sm:inline-block" />
                  <span className="truncate">{purpose.sub}</span>
                </>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {order.can_approve && (
              <>
                <Button variant="secondary" onClick={() => setAction("reject")}>Reject</Button>
                <Button onClick={() => setAction("approve")}>Approve</Button>
              </>
            )}
            {canIssue && <Button onClick={() => setAction("issue")}>Issue fuel</Button>}
            <ActionsMenu items={menu} />
          </div>
        </div>
      </div>

      {notice && <p className="rounded-xl border border-success-100 bg-success-50 px-4 py-3 text-sm text-success-700">{notice}</p>}
      {rejection && (
        <p className="rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
          <span className="font-semibold">Rejected{rejection.approver_name ? ` by ${rejection.approver_name}` : ""}.</span>
          {rejection.notes ? ` ${rejection.notes}` : ""}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div className="min-w-0 space-y-6">
          {/* ── Order information ─────────────────────────────── */}
          <Card title="Order information" icon={<IconFuel />}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Info label="Order number">{order.order_number}</Info>
              <Info label="Order type">{type.label}</Info>
              <Info label="Provider">{order.provider_name || "—"}</Info>
              <Info label="Fuel station">{order.station_name || "—"}</Info>
              <Info label="Payment">{PAYMENT_TYPE_LABEL[order.payment_type] ?? order.payment_type}</Info>
              {order.reference_code ? <Info label="Reference code">{order.reference_code}</Info> : null}
              {order.notes ? <Info label="Notes" wide><span className="whitespace-pre-wrap">{order.notes}</span></Info> : null}
            </dl>
          </Card>

          {/* ── Fuel details ──────────────────────────────────── */}
          <Card title="Fuel details" icon={<IconFuel />} tone="bg-warning-50 text-warning-600">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Big label="Litres requested" value={litres(order.liters_requested)} />
              {order.liters_approved ? <Big label="Litres approved" value={litres(order.liters_approved)} tone="text-brand-700" /> : null}
              {order.liters_issued ? <Big label="Litres issued" value={litres(order.liters_issued)} tone="text-success-700" /> : null}
              <Info label="Price per litre">{price > 0 ? `${fuelMoney(price, cur)} / L` : "Not set"}</Info>
            </div>
          </Card>

          {/* ── What the fuel is for ──────────────────────────── */}
          <Card
            title={order.order_source === "clearance" ? "Clearance file" : order.order_source === "office" ? "Office vehicle / generator" : "Transportation details"}
            icon={type.icon}
            tone={type.tone}
            action={purpose.href ? (
              <Link href={purpose.href}>
                <Button variant="secondary">{order.order_source === "clearance" ? "View file" : "View trip"}</Button>
              </Link>
            ) : undefined}
          >
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              {order.order_source === "office" ? (
                <>
                  <Info label="Asset">{order.office_asset_name || "—"}</Info>
                  <Info label="Plate / identifier">{order.office_asset_plate || "—"}</Info>
                </>
              ) : (
                <>
                  <Info label={order.order_source === "clearance" ? "File" : "Trip"}>
                    {purpose.href ? <Link href={purpose.href} className="font-medium text-brand-600 hover:text-brand-700">{purpose.ref}</Link> : purpose.ref}
                  </Info>
                  <Info label="Client">{purpose.sub || "—"}</Info>
                  <Info label={order.truck_plates?.length > 1 ? "Trucks" : "Truck"}>{order.truck_plates?.length ? order.truck_plates.join(", ") : order.vehicle_name || "—"}</Info>
                  {order.driver_name ? <Info label="Driver">{order.driver_name}</Info> : null}
                </>
              )}
            </dl>
          </Card>

          {/* ── Financial information ─────────────────────────── */}
          <Card title="Financial information" icon={<IconRevenue />} tone="bg-success-50 text-success-600">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Big label="Estimated cost" value={price > 0 ? fuelMoney(estimate, cur) : "Not calculated"} hint="Litres approved (or requested) × price" />
              {actual !== null ? <Big label="Actual cost" value={fuelMoney(actual, cur)} hint="When paid" /> : null}
              {order.payment_type === "credit" ? (
                <Info label="Owed to provider">
                  {owed !== null ? fuelMoney(owed, cur) : "—"}
                  <span className="block text-xs text-ink-500">Credit balance now</span>
                </Info>
              ) : (
                <>
                  <Info label="Provider deposit balance">
                    {cash !== null ? fuelMoney(cash, cur) : "—"}
                    <span className="block text-xs text-ink-500">Balance now</span>
                  </Info>
                  {status !== "issued" && cash !== null && price > 0 && status !== "cancelled" && status !== "rejected" ? (
                    <Info label="Balance after this order">
                      <span className={cash - estimate < 0 ? "font-semibold text-error-600" : ""}>{fuelMoney(cash - estimate, cur)}</span>
                      <span className="block text-xs text-ink-500">{cash - estimate < 0 ? "Not enough on deposit to issue" : "If issued at the estimate"}</span>
                    </Info>
                  ) : null}
                </>
              )}
            </div>
          </Card>
        </div>

        {/* ── Reference sidebar ───────────────────────────────── */}
        <div className="min-w-0 space-y-6">
          <Card title="Reference information">
            <dl className="space-y-4">
              <Info label="Created">{formatDateTime(order.created_at)}</Info>
              <Info label="Last updated">{formatDateTime(order.updated_at)}</Info>
              <div className="border-t border-ink-100" />
              <Info label="Requested by">{order.requested_by_name || "—"}</Info>
              {order.approved_by_name ? (
                <Info label={status === "rejected" ? "Rejected by" : "Approved by"}>
                  {order.approved_by_name}
                  {order.approved_at ? <span className="block text-xs text-ink-500">{formatDateTime(order.approved_at)}</span> : null}
                </Info>
              ) : null}
              {order.issued_by_name ? (
                <Info label="Paid by">
                  {order.issued_by_name}
                  {order.issued_at ? <span className="block text-xs text-ink-500">{formatDateTime(order.issued_at)}</span> : null}
                </Info>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>

      {/* ── Approval steps ────────────────────────────────────── */}
      <Card
        title="Approval steps"
        subtitle="Each level, who signed off, the litres approved and when."
        action={<span className="text-sm font-medium tabular-nums text-ink-500">{order.required_approval_levels} level{order.required_approval_levels === 1 ? "" : "s"}</span>}
      >
        <ul className={`grid gap-4 ${order.required_approval_levels > 1 ? "sm:grid-cols-2" : ""}`}>
          {Array.from({ length: order.required_approval_levels }, (_, i) => i + 1).map((level) => {
            const step = order.approvals.find((a) => a.level === level);
            const waiting = !step && status === "pending" && order.next_approval_level === level;
            const accent = step?.status === "approved" ? "border-l-success-500" : step?.status === "rejected" ? "border-l-error-500" : waiting ? "border-l-warning-500" : "border-l-ink-300";
            const [word, tone] = step
              ? step.status === "approved" ? ["Approved", "bg-success-50 text-success-700"] : ["Rejected", "bg-error-50 text-error-700"]
              : waiting ? ["Waiting", "bg-warning-50 text-warning-700"] : ["Not reached", "bg-ink-100 text-ink-600"];
            return (
              <li key={level} className={`rounded-xl border border-l-4 border-ink-200 bg-ink-50/60 p-4 ${accent}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums text-ink-600">Level {level}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{word}</span>
                </div>
                {step ? (
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-ink-600">
                    <span>By <span className="font-medium text-ink-800">{step.approver_name || "—"}</span></span>
                    {step.approved_liters ? <><span aria-hidden className="text-ink-300">·</span><span className="font-medium tabular-nums text-ink-900">{litres(step.approved_liters)}</span></> : null}
                    <span aria-hidden className="text-ink-300">·</span>
                    <time className="tabular-nums text-ink-500">{formatDate(step.decided_at)}</time>
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-ink-500">{waiting ? "Waiting for this level to decide." : status === "pending" ? "After the level before it." : "—"}</p>
                )}
                {step?.notes ? <p className="mt-2 border-t border-ink-200 pt-2 text-xs leading-relaxed text-ink-500">{step.notes}</p> : null}
              </li>
            );
          })}
        </ul>
      </Card>

      <DocumentsPanel appLabel="fuel" modelName="fuelorder" objectId={order.id} subtitle="Fuel receipts and supporting documents." />

      <FuelOrderActionModal
        order={order}
        action={action}
        onClose={() => setAction(null)}
        onDone={(updated) => {
          const done = action;
          setAction(null);
          setOrder(updated);
          setNotice(
            done === "approve" ? (updated.order_status === "approved" ? "Order approved. It can now be issued." : "Approved at this level. The next level decides next.")
            : done === "reject" ? "Order rejected."
            : done === "issue" ? "Fuel issued and paid from the provider account."
            : "Order cancelled.",
          );
        }}
      />
    </div>
  );
}
