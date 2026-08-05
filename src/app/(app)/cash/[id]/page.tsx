"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconCash } from "@/components/icons";

interface CashReq {
  id: string; request_number: string; description: string; category_name: string | null;
  currency: string; amount_requested: string; amount_approved: string; amount_paid: string;
  urgency: string; preferred_payment_method: string; payment_status: string;
  requested_by_username: string; approval_status: string; approval_notes: string;
}

function money(n: number | string, currency = "TZS") { return `${currency} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`; }

export default function CashRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const [req, setReq] = useState<CashReq | null>(null);
  const [actionKind, setActionKind] = useState<"approve" | "record_payment" | null>(null);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get(`/api/v1/cash-requests/${id}/`).then((r) => setReq(r.data)).catch(() => {});
  useEffect(() => { if (id) load(); }, [id]);

  function openAction(kind: "approve" | "record_payment") {
    setActionKind(kind);
    setAmount(kind === "approve" ? (req?.amount_requested ?? "") : "");
    setNotes(""); setErr(null);
  }

  async function reject() {
    setErr(null);
    try { await api.post(`/api/v1/cash-requests/${id}/reject/`, {}); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't reject."); }
  }

  async function submitAction(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      if (actionKind === "approve") await api.post(`/api/v1/cash-requests/${id}/approve/`, { amount_approved: amount, notes });
      else await api.post(`/api/v1/cash-requests/${id}/record_payment/`, { amount });
      setActionKind(null); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Action failed."); }
    finally { setBusy(false); }
  }

  if (!req) return <div className="text-sm text-ink-400">Loading…</div>;

  return (
    <div>
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:underline">← Cash requests</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconCash className="h-3.5 w-3.5 text-brand-500" /> Cash request
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{req.request_number}</div>
            <div className="mt-1 text-sm text-ink-500">{req.description}{req.category_name ? ` · ${req.category_name}` : ""}</div>
          </div>
          <div className="flex gap-2"><Badge value={req.approval_status} /><Badge value={req.payment_status} /></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Requested by</div><div className="text-sm font-medium text-ink-800">{req.requested_by_username}</div></div>
          <div><div className="text-xs text-ink-400">Urgency</div><Badge value={req.urgency} /></div>
          <div><div className="text-xs text-ink-400">Preferred method</div><div className="text-sm font-medium capitalize text-ink-800">{req.preferred_payment_method}</div></div>
          {req.approval_notes && <div><div className="text-xs text-ink-400">Approval notes</div><div className="text-sm font-medium text-ink-800">{req.approval_notes}</div></div>}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">Requested</div><div className="text-lg font-bold text-ink-900">{money(req.amount_requested, req.currency)}</div></div>
          <div><div className="text-xs text-ink-400">Approved</div><div className="text-lg font-bold text-brand-600">{money(req.amount_approved, req.currency)}</div></div>
          <div><div className="text-xs text-ink-400">Paid</div><div className="text-lg font-bold text-emerald-600">{money(req.amount_paid, req.currency)}</div></div>
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        {req.approval_status === "pending" && (
          <div className="mt-4 flex gap-2 border-t border-ink-100 pt-4">
            <Button onClick={() => openAction("approve")}>Approve</Button>
            <Button variant="ghost" onClick={reject}>Reject</Button>
          </div>
        )}
        {req.approval_status === "approved" && req.payment_status !== "paid" && (
          <div className="mt-4 border-t border-ink-100 pt-4">
            <Button onClick={() => openAction("record_payment")}>Record payment</Button>
          </div>
        )}
      </Card>

      <DocumentsPanel appLabel="cash" modelName="cashrequest" objectId={req.id} />

      <Modal open={!!actionKind} onClose={() => setActionKind(null)} title={actionKind === "approve" ? "Approve request" : "Record payment"}>
        <form onSubmit={submitAction} className="space-y-4">
          <Field label={actionKind === "approve" ? "Amount to approve" : "Amount paid"} type="number" required autoFocus
            value={amount} onChange={(e) => setAmount(e.target.value)} />
          {actionKind === "approve" && <Field label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />}
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setActionKind(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
