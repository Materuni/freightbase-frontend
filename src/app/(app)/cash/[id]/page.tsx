"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge, SummaryItem, Avatar, Tag } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { usePermissions } from "@/lib/permissions";
import { IconCash, IconArrowRight, IconCheck } from "@/components/icons";
import { ApprovalModal } from "@/components/cash/ApprovalModal";
import { PayModal } from "@/components/cash/PayModal";
import { CancelPaymentModal } from "@/components/cash/CancelPaymentModal";
import { money } from "@/components/cash/money";
import { nextRequiredLevel, CLASSIFICATION_TAGS, type CashRequest } from "@/components/cash/types";

export default function CashRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const [req, setReq] = useState<CashRequest | null>(null);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const isOwner = usePermissions((s) => s.isOwner);
  const isHOD = usePermissions((s) => s.isHOD);
  const isFinance = usePermissions((s) => s.isFinance);

  const load = () => api.get(`/api/v1/cash-requests/${id}/`).then((r) => setReq(r.data)).catch(() => {});
  useEffect(() => { if (id) load(); }, [id]);

  if (!req) return <div className="text-sm text-ink-400">Loading…</div>;

  const level = nextRequiredLevel(req);
  const canDecide = isOwner || isHOD || isFinance;
  const canPay = isFinance || (isOwner && req.preferred_payment_method === "bank");

  return (
    <div>
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:underline">← Cash requests</Link>

      <Card className="card-elevated mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconCash className="h-3.5 w-3.5 text-brand-500" /> Cash request
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{req.request_number}</div>
            <div className="mt-1 text-sm text-ink-500">{req.description}{req.category_name ? ` · ${req.category_name}` : ""}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {req.urgency === "urgent" && <Tag tone="warning">Urgent</Tag>}
              {CLASSIFICATION_TAGS.filter((t) => req[t.key]).map((t) => <Tag key={t.key}>{t.label}</Tag>)}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex gap-2"><Badge value={req.approval_status} /><Badge value={req.payment_status} /></div>
            {level && req.required_approval_levels > 1 && (
              <span className="text-xs text-ink-400">Awaiting level {level} of {req.required_approval_levels}</span>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-ink-400">Requested by</div>
            <div className="mt-1 flex items-center gap-2"><Avatar name={req.requested_by_username} /><span className="text-sm font-semibold text-ink-800">{req.requested_by_username}</span></div>
          </div>
          <SummaryItem label="Urgency"><Badge value={req.urgency} /></SummaryItem>
          <SummaryItem label="Preferred method"><span className="capitalize">{req.preferred_payment_method}</span></SummaryItem>
          {req.approval_notes && <SummaryItem label="Approval notes">{req.approval_notes}</SummaryItem>}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <SummaryItem label="Requested"><span className="text-lg font-bold text-ink-900">{money(req.amount_requested, req.currency)}</span></SummaryItem>
          <SummaryItem label="Approved"><span className="text-lg font-bold text-brand-600">{money(req.amount_approved, req.currency)}</span></SummaryItem>
          <SummaryItem label="Paid"><span className="text-lg font-bold text-success-600">{money(req.amount_paid, req.currency)}</span></SummaryItem>
        </div>

        {(req.approval_status === "pending" || (req.approval_status === "approved" && req.payment_status !== "paid") || req.payment_status === "paid") && (
          <div className="mt-4 flex gap-2 border-t border-ink-100 pt-4">
            {req.approval_status === "pending" && canDecide && <Button onClick={() => setApprovalOpen(true)}>Decide</Button>}
            {req.approval_status === "approved" && req.payment_status !== "paid" && canPay && <Button onClick={() => setPayOpen(true)}>Record payment</Button>}
            {req.payment_status === "paid" && canPay && <Button variant="ghost" onClick={() => setCancelOpen(true)}>Cancel payment</Button>}
          </div>
        )}
      </Card>

      {req.approvals.length > 0 && (
        <Card className="mb-6 p-6">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Approval history</div>
          <ol className="space-y-3">
            {req.approvals.map((a) => (
              <li key={a.id} className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${a.status === "approved" ? "bg-success-50 text-success-600" : "bg-error-50 text-error-600"}`}>
                  <IconCheck className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1 text-sm">
                  <div className="font-semibold text-ink-800">
                    Level {a.level} — {a.approver_username} <span className="font-normal text-ink-400">{a.status}</span>
                    {a.approved_amount && <span className="font-normal text-ink-500"> · {money(a.approved_amount, req.currency)}</span>}
                  </div>
                  {a.notes && <div className="mt-0.5 text-ink-500">{a.notes}</div>}
                  <div className="mt-0.5 text-xs text-ink-400">{new Date(a.decided_at).toLocaleString()}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <DocumentsPanel appLabel="cash" modelName="cashrequest" objectId={req.id} />

      <ApprovalModal open={approvalOpen} onClose={() => setApprovalOpen(false)} request={req} onDone={load} />
      <PayModal open={payOpen} onClose={() => setPayOpen(false)} request={req} onDone={load} />
      <CancelPaymentModal open={cancelOpen} onClose={() => setCancelOpen(false)} request={req} onDone={load} />
    </div>
  );
}
