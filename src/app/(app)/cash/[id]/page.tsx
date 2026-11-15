"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, Avatar, Tag, PageLoader } from "@/components/primitives";
import { DetailActions } from "@/components/DetailActions";
import { resolveSinglePrimaryActions } from "@/lib/detailActions";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { ApprovalModal } from "@/components/cash/ApprovalModal";
import { PayModal } from "@/components/cash/PayModal";
import { CancelPaymentModal } from "@/components/cash/CancelPaymentModal";
import { CancelRequestModal } from "@/components/cash/CancelRequestModal";
import { EditRequestModal } from "@/components/cash/EditRequestModal";
import { RejectRequestModal } from "@/components/cash/RejectRequestModal";
import { formatDate, paymentMethodLabel, remainingToPay, requestTypeLabel } from "@/components/cash/formatters";
import { money } from "@/components/cash/money";
import type { CashRequest } from "@/components/cash/types";
import { formatCashCategoryLabel, formatClientName } from "@/lib/textFormatting";

interface ClearanceFileRef {
  id: string;
  file_ref: string;
  client_name: string;
  bl_number: string;
  origin: string;
  destination: string;
  file_type_name: string | null;
  latest_clearance_status: string | null;
  file_status: string;
}

interface TripRef {
  id: string;
  reference: string;
  client_name: string | null;
  origin: string;
  destination: string;
  trip_status: string;
  departure_date: string | null;
}

interface VehicleRef {
  id: string;
  name: string;
  plate_number: string;
}

interface ServiceProviderRef {
  id: string;
  name: string;
}

interface BranchRef {
  id: string;
  name: string;
  branch_code: string;
}

interface PaymentTranche {
  id: string;
  amount: string;
  charges: string;
  currency: string;
  transaction_type: string;
  is_reversed: boolean;
  created_at: string;
  description: string;
  branch_name: string | null;
}

function SectionCard({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </Card>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-medium text-ink-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900">{children}</dd>
    </div>
  );
}

export default function CashRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const email = useAuth((s) => s.email);
  const [req, setReq] = useState<CashRequest | null>(null);
  const [payments, setPayments] = useState<PaymentTranche[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearance, setClearance] = useState<ClearanceFileRef | null>(null);
  const [trip, setTrip] = useState<TripRef | null>(null);
  const [vehicle, setVehicle] = useState<VehicleRef | null>(null);
  const [provider, setProvider] = useState<ServiceProviderRef | null>(null);
  const [branch, setBranch] = useState<BranchRef | null>(null);

  const [approvalOpen, setApprovalOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelTx, setCancelTx] = useState<PaymentTranche | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelRequestOpen, setCancelRequestOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const permissionsLoaded = usePermissions((s) => s.loaded);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get(`/api/v1/cash-requests/${id}/`);
      setReq(r.data);
      try {
        const p = await api.get(`/api/v1/cash-requests/${id}/payments/`);
        setPayments(apiList(p.data));
      } catch {
        setPayments([]);
      }
    } catch {
      setReq(null);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (id) load(); }, [id]);

  useEffect(() => {
    if (!req) return;
    setClearance(null);
    setTrip(null);
    setVehicle(null);
    setProvider(null);
    setBranch(null);

    const tasks: Promise<void>[] = [];
    if (req.clearance_file) {
      tasks.push(
        api.get(`/api/v1/clearance-files/${req.clearance_file}/`)
          .then((r) => setClearance(r.data))
          .catch(() => {}),
      );
    }
    if (req.trip) {
      tasks.push(
        api.get(`/api/v1/trips/${req.trip}/`)
          .then((r) => setTrip(r.data))
          .catch(() => {}),
      );
    }
    if (req.vehicle) {
      tasks.push(
        api.get(`/api/v1/vehicles/${req.vehicle}/`)
          .then((r) => setVehicle(r.data))
          .catch(() => {}),
      );
    }
    if (req.service_provider) {
      tasks.push(
        api.get(`/api/v1/cash-service-providers/${req.service_provider}/`)
          .then((r) => setProvider(r.data))
          .catch(() => {}),
      );
    }
    if (req.branch) {
      tasks.push(
        api.get(`/api/v1/branches/${req.branch}/`)
          .then((r) => setBranch(r.data))
          .catch(() => {}),
      );
    }
    void Promise.all(tasks);
  }, [req?.id]);

  if (loading) return <PageLoader />;

  if (!req) {
    return (
      <div className="mx-auto max-w-4xl">
        <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>
        <Card className="mt-4 p-6">
          <p className="text-sm text-error-700">This request could not be found.</p>
        </Card>
      </div>
    );
  }

  const isCanceled = req.status === "suspended";
  const canDecide = Boolean(req.can_approve);
  const canPay = Boolean(req.can_pay);
  const canCancelPayment = Boolean(req.can_cancel_payment);
  const canRejectAfterApprove = Boolean(req.can_reject) && req.approval_status === "approved";
  const canEdit = !isCanceled && req.approval_status === "pending" && req.requested_by_email === email;
  const canCancelRequest = canEdit;
  const remaining = remainingToPay(req);
  const isRejected = req.approval_status === "rejected";

  const { primary: headerPrimary, overflow: headerOverflow } = resolveSinglePrimaryActions([
    {
      id: "pay",
      label: "Process payment",
      shortLabel: "Pay",
      when: canPay,
      primaryPriority: 1,
      onClick: () => setPayOpen(true),
    },
    {
      id: "decide",
      label: "Approve request",
      shortLabel: "Approve",
      when: canDecide,
      primaryPriority: 2,
      onClick: () => setApprovalOpen(true),
    },
    {
      id: "edit",
      label: "Edit",
      when: canEdit,
      primaryPriority: 3,
      onClick: () => setEditOpen(true),
    },
    {
      id: "cancel-request",
      label: "Cancel request",
      when: canCancelRequest,
      destructive: true,
      onClick: () => setCancelRequestOpen(true),
    },
    {
      id: "reject",
      label: "Reject request",
      when: canRejectAfterApprove,
      destructive: true,
      onClick: () => setRejectOpen(true),
    },
    {
      id: "cancel-payment",
      label: "Cancel all payments",
      when: canCancelPayment,
      onClick: () => { setCancelTx(null); setCancelOpen(true); },
    },
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>

      <div className="mt-4 mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-900">{formatCashCategoryLabel(req.category_name) || req.request_number}</h1>
            {req.is_iou_request && <Tag tone="warning">IOU</Tag>}
            {isRejected && <Tag tone="warning">Rejected</Tag>}
            {isCanceled && <Tag>Canceled</Tag>}
          </div>
          <p className="mt-1 text-sm text-ink-500">{req.request_number}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!isCanceled && <Badge value={req.approval_status} />}
            <Badge value={req.payment_status} />
            {req.urgency === "urgent" && <Tag tone="warning">Urgent</Tag>}
          </div>
        </div>

        <DetailActions
          primary={headerPrimary}
          overflow={headerOverflow}
          loading={!permissionsLoaded}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionCard title="Request information">
            <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <DetailField label="Request number">{req.request_number}</DetailField>
              <DetailField label="Request type">
                {requestTypeLabel(req)}
                {req.is_iou_request && <span className="ml-2 text-xs font-semibold text-warning-700">IOU</span>}
              </DetailField>
              <DetailField label="Category">{formatCashCategoryLabel(req.category_name) || "—"}</DetailField>
              <DetailField label="Urgency"><span className="capitalize">{req.urgency}</span></DetailField>
              <DetailField label="Service provider">{provider?.name ?? "—"}</DetailField>
              <DetailField label="Preferred payment">{paymentMethodLabel(req.preferred_payment_method)}</DetailField>
            </dl>
            <div className="mt-4 border-t border-ink-100 pt-4">
              <DetailField label="Description">{req.description || "—"}</DetailField>
            </div>
            {vehicle && (
              <div className="mt-4 border-t border-ink-100 pt-4">
                <DetailField label="Vehicle">
                  {vehicle.name}
                  {vehicle.plate_number && <span className="ml-1 text-ink-500">({vehicle.plate_number})</span>}
                </DetailField>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Financial information">
            <dl className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <DetailField label="Amount requested">
                <span className="text-lg font-semibold tabular-nums">{money(req.amount_requested, req.currency)}</span>
              </DetailField>
              <DetailField label="Amount approved">
                {Number(req.amount_approved) > 0 ? (
                  <span className="text-lg font-semibold tabular-nums">{money(req.amount_approved, req.currency)}</span>
                ) : (
                  <span className="text-ink-500">Not approved yet</span>
                )}
              </DetailField>
              {Number(req.amount_approved) > 0 && (
                <>
                  <DetailField label="Paid to date">
                    <span className="text-lg font-semibold tabular-nums">{money(req.amount_paid, req.currency)}</span>
                  </DetailField>
                  <DetailField label="Remaining">
                    <span className="text-lg font-semibold tabular-nums">{money(remaining, req.currency)}</span>
                  </DetailField>
                </>
              )}
            </dl>
            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-ink-100 pt-6 sm:grid-cols-3">
              <DetailField label="Payment method">{paymentMethodLabel(req.preferred_payment_method)}</DetailField>
              <DetailField label="Approval status"><Badge value={req.approval_status} /></DetailField>
              <DetailField label="Payment status"><Badge value={req.payment_status} /></DetailField>
            </dl>
            {Number(req.transaction_charges) > 0 && (
              <div className="mt-4 border-t border-ink-100 pt-4">
                <DetailField label="Transaction charges">{money(req.transaction_charges, req.currency)}</DetailField>
              </div>
            )}
            {req.approval_notes && (
              <div className="mt-4 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600">{req.approval_notes}</div>
            )}
          </SectionCard>

          {payments.length > 0 && (
            <SectionCard title="Payment transactions" subtitle="Each disbursement can be reversed on its own.">
              <ul className="divide-y divide-ink-100">
                {payments.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold text-ink-800">
                        {t.transaction_type === "expense" ? "Cash / mobile payment" : "Bank / cheque payment"}
                        {t.is_reversed && <span className="ml-2 text-xs font-medium text-warning-700">Cancelled</span>}
                      </p>
                      <p className="mt-0.5 text-sm tabular-nums text-ink-700">{money(t.amount, t.currency)}</p>
                      {Number(t.charges) > 0 && (
                        <p className="text-xs text-ink-500">Charges {money(t.charges, t.currency)}</p>
                      )}
                      {t.branch_name && <p className="text-xs text-ink-500">Branch: {t.branch_name}</p>}
                      {t.description && <p className="mt-1 text-xs text-ink-400">{t.description}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs text-ink-400">{formatDate(t.created_at, true)}</span>
                      {canCancelPayment && !t.is_reversed && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-error-600 hover:text-error-700"
                          onClick={() => { setCancelOpen(false); setCancelTx(t); }}
                        >
                          Cancel this payment
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {req.is_file_request && req.clearance_file && (
            <SectionCard
              title="Clearance file"
              subtitle="This cash request is linked to a clearance file."
              action={
                <Link href={`/clearance/${req.clearance_file}`}>
                  <Button variant="ghost">View file</Button>
                </Link>
              }
            >
              {clearance ? (
                <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <DetailField label="File number">{clearance.file_ref}</DetailField>
                  <DetailField label="Client">{formatClientName(clearance.client_name) || "—"}</DetailField>
                  <DetailField label="BL number">{clearance.bl_number || "—"}</DetailField>
                  <DetailField label="File type">{clearance.file_type_name || "—"}</DetailField>
                  <DetailField label="Origin">{clearance.origin || "—"}</DetailField>
                  <DetailField label="Destination">{clearance.destination || "—"}</DetailField>
                  <DetailField label="Clearance status">{clearance.latest_clearance_status || "—"}</DetailField>
                  <DetailField label="Status"><span className="capitalize">{clearance.file_status?.replace(/_/g, " ") ?? "—"}</span></DetailField>
                </dl>
              ) : (
                <p className="text-sm text-ink-400">Loading clearance details…</p>
              )}
            </SectionCard>
          )}

          {req.is_transportation_request && req.trip && (
            <SectionCard
              title="Transportation"
              subtitle="This cash request is linked to a trip."
              action={
                <Link href={`/trips/${req.trip}`}>
                  <Button variant="ghost">View trip</Button>
                </Link>
              }
            >
              {trip ? (
                <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <DetailField label="Trip number">{trip.reference}</DetailField>
                  <DetailField label="Client">{formatClientName(trip.client_name) || "—"}</DetailField>
                  <DetailField label="Origin">{trip.origin || "—"}</DetailField>
                  <DetailField label="Destination">{trip.destination || "—"}</DetailField>
                  <DetailField label="Departure">{formatDate(trip.departure_date)}</DetailField>
                  <DetailField label="Trip status"><span className="capitalize">{trip.trip_status?.replace(/_/g, " ") ?? "—"}</span></DetailField>
                  {vehicle && (
                    <>
                      <DetailField label="Vehicle">{vehicle.name}</DetailField>
                      <DetailField label="Plate">{vehicle.plate_number || "—"}</DetailField>
                    </>
                  )}
                </dl>
              ) : (
                <p className="text-sm text-ink-400">Loading trip details…</p>
              )}
            </SectionCard>
          )}

          {req.approvals.length > 0 && (
            <SectionCard title="Approval history">
              <ol className="space-y-4">
                {req.approvals.map((a) => (
                  <li key={a.id} className="rounded-xl border border-ink-100 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-800">
                        Level {a.level} · {a.approver_name}
                      </span>
                      <Badge value={a.status} />
                    </div>
                    {a.approved_amount && Number(a.approved_amount) > 0 && (
                      <p className="mt-1 text-sm text-ink-600">Approved {money(a.approved_amount, req.currency)}</p>
                    )}
                    {a.notes && <p className="mt-1 text-sm text-ink-500">{a.notes}</p>}
                    <p className="mt-1 text-xs text-ink-400">{formatDate(a.decided_at, true)}</p>
                  </li>
                ))}
              </ol>
            </SectionCard>
          )}

          <DocumentsPanel appLabel="cash" modelName="cashrequest" objectId={req.id} />
        </div>

        <div className="space-y-6 lg:col-span-1">
          <SectionCard title="Request details">
            <dl className="space-y-4">
              <DetailField label="Requested by">
                <div className="flex items-center gap-2">
                  <Avatar name={req.requested_by_name} />
                  <span>{req.requested_by_name}</span>
                </div>
              </DetailField>
              <DetailField label="Created">{formatDate(req.created_at, true)}</DetailField>
              <DetailField label="Last updated">{formatDate(req.updated_at, true)}</DetailField>
              {req.approved_at && (
                <DetailField label="Approved at">{formatDate(req.approved_at, true)}</DetailField>
              )}
              <DetailField label="Payment branch">
                {branch ? `${branch.name} (${branch.branch_code})` : req.branch ? "—" : "Not assigned"}
              </DetailField>
              {req.bulk_payment_batch && (
                <DetailField label="Bulk payment">Part of a bulk payment batch</DetailField>
              )}
            </dl>
          </SectionCard>
        </div>
      </div>

      <ApprovalModal open={approvalOpen} onClose={() => setApprovalOpen(false)} request={req} onDone={load} />
      <PayModal open={payOpen} onClose={() => setPayOpen(false)} request={req} onDone={load} />
      <CancelPaymentModal
        open={cancelOpen || !!cancelTx}
        onClose={() => { setCancelOpen(false); setCancelTx(null); }}
        request={req}
        onDone={load}
        transactionId={cancelTx?.id}
        trancheAmount={cancelTx?.amount}
      />
      <RejectRequestModal open={rejectOpen} onClose={() => setRejectOpen(false)} request={req} onDone={load} />
      <CancelRequestModal open={cancelRequestOpen} onClose={() => setCancelRequestOpen(false)} request={req} onDone={load} />
      <EditRequestModal open={editOpen} onClose={() => setEditOpen(false)} request={req} onDone={load} />
    </div>
  );
}
