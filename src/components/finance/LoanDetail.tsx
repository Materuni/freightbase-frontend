"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, PageLoader, SummaryItem, TextArea, Field, Select, TableSkeletonRows } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { BranchPicker } from "@/components/BranchPicker";
import { Modal } from "@/components/Modal";
import { LoanApprovalTimeline } from "@/components/finance/LoanApprovalTimeline";
import { errText, money } from "@/components/finance/formatters";
import type { Loan, LoanPayment, PaymentMethod } from "@/components/finance/types";

const LEVELS = ["guarantor", "hod", "accountant", "management"] as const;
const LEVEL_LABELS: Record<typeof LEVELS[number], string> = {
  guarantor: "guarantor",
  hod: "HOD",
  accountant: "Head of Finance",
  management: "management",
};

function canEditLoan(loan: Loan) {
  return (
    loan.guarantor_approval_status === "pending"
    && loan.hod_approval_status === "pending"
    && loan.accountant_approval_status === "pending"
    && loan.final_approval_status === "pending"
  );
}

export function LoanDetail({
  backHref,
  backLabel,
  editHref,
}: {
  backHref: string;
  backLabel: string;
  editHref?: string;
}) {
  const { id } = useParams<{ id: string }>();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [payments, setPayments] = useState<LoanPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [act, setAct] = useState<{ level: typeof LEVELS[number]; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [branch, setBranch] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => api.get(`/api/v1/loans/${id}/`).then((r) => setLoan(r.data)).catch(() => setLoan(null));

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!loan || loan.payment_status !== "paid") {
      setPayments([]);
      return;
    }
    setPaymentsLoading(true);
    api.get(`/api/v1/loan-payments/?loan=${loan.id}`)
      .then((r) => setPayments(r.data.results ?? r.data))
      .catch(() => setPayments([]))
      .finally(() => setPaymentsLoading(false));
  }, [loan?.id, loan?.payment_status]);

  async function decide() {
    if (!act || !loan) return;
    if (act.action === "reject" && !comment.trim()) {
      setError("A comment is required when rejecting.");
      return;
    }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${loan.id}/approve/`, { level: act.level, action: act.action, comment });
      setAct(null); setComment("");
      load();
    } catch (e) { setError(errText(e, "Failed.")); }
    finally { setBusy(false); }
  }

  async function disburse() {
    if (!loan || !branch) {
      setError("Pick a branch.");
      return;
    }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${loan.id}/pay/`, {
        branch,
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim(),
        notes: paymentNotes.trim(),
      });
      setPayOpen(false);
      load();
    } catch (e) { setError(errText(e, "Disbursement failed.")); }
    finally { setBusy(false); }
  }

  if (!loan) return <PageLoader />;

  const showEdit = editHref && canEditLoan(loan);

  return (
    <div className="space-y-4">
      <Link href={backHref} className="text-sm font-semibold text-brand-600">← {backLabel}</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{loan.employee_name}</h1>
          <p className="text-sm text-ink-500">{money(loan.amount, loan.currency)} · {loan.loan_term_months} months</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showEdit && (
            <Link href={editHref} className="inline-flex items-center rounded-lg border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50">
              Edit
            </Link>
          )}
          {LEVELS.map((level) => loan.can_approve_at?.[level] ? (
            <Button key={level} onClick={() => setAct({ level, action: "approve" })}>
              Approve as {LEVEL_LABELS[level]}
            </Button>
          ) : null)}
          {loan.can_pay && <Button onClick={() => setPayOpen(true)}>Disburse</Button>}
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <Card className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-3">
        <SummaryItem label="Guarantor">{loan.guarantor_name || "—"}</SummaryItem>
        <SummaryItem label="Amount">{money(loan.amount, loan.currency)}</SummaryItem>
        <SummaryItem label="Monthly">{money(loan.monthly_payment, loan.currency)}</SummaryItem>
        <SummaryItem label="Remaining">{money(loan.remaining_balance, loan.currency)}</SummaryItem>
        <SummaryItem label="Start">{loan.start_date}</SummaryItem>
        <SummaryItem label="End">{loan.end_date || "—"}</SummaryItem>
        <SummaryItem label="Disbursement"><Badge value={loan.payment_status} /></SummaryItem>
        <SummaryItem label="Repayment"><Badge value={loan.repayment_status} /></SummaryItem>
      </Card>

      {loan.description && <Card className="p-4 text-sm text-ink-600">{loan.description}</Card>}

      <div>
        <h2 className="mb-3 text-lg font-semibold text-ink-900">Approval workflow</h2>
        <LoanApprovalTimeline loan={loan} />
      </div>

      {loan.payment_status === "paid" && (
        <Card className="overflow-x-auto p-0">
          <div className="border-b border-ink-200 px-4 py-3">
            <h2 className="text-lg font-semibold text-ink-900">Repayment history</h2>
            <p className="text-sm text-ink-500">Installments deducted from salary.</p>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {paymentsLoading && <TableSkeletonRows columns={4} />}
              {!paymentsLoading && payments.map((row) => (
                <tr key={row.id} className="border-t border-ink-100">
                  <td className="px-4 py-3">{row.payment_date}</td>
                  <td className="px-4 py-3">{money(row.amount, loan.currency)}</td>
                  <td className="px-4 py-3 text-ink-600">{row.description || "—"}</td>
                  <td className="px-4 py-3"><Badge value={row.status} /></td>
                </tr>
              ))}
              {!paymentsLoading && payments.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-400">No repayments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      )}

      <ConfirmModal
        open={!!act}
        onClose={() => { setAct(null); setComment(""); setError(null); }}
        onConfirm={decide}
        title={`${act?.action === "reject" ? "Reject" : "Approve"} as ${act ? LEVEL_LABELS[act.level] : ""}`}
        confirmLabel={act?.action === "reject" ? "Reject" : "Approve"}
        variant={act?.action === "reject" ? "danger" : "primary"}
        loading={busy}
      >
        <TextArea
          label="Comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          hint={act?.action === "reject" ? "Required when rejecting." : "Optional when approving."}
        />
        {act?.action === "approve" && (
          <button type="button" className="mt-2 text-sm text-error-600" onClick={() => setAct(act ? { ...act, action: "reject" } : null)}>
            Reject instead
          </button>
        )}
      </ConfirmModal>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Disburse loan">
        <p className="mb-3 text-sm text-ink-500">{loan.employee_name} · {money(loan.amount, loan.currency)}</p>
        <div className="space-y-3">
          <BranchPicker value={branch} onChange={setBranch} label="Paying branch" required />
          <Select label="Payment method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="mobile">Mobile money</option>
            <option value="cheque">Cheque</option>
          </Select>
          <Field label="Reference number" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
          <TextArea label="Notes" value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPayOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={disburse}>Disburse</Button>
        </div>
      </Modal>
    </div>
  );
}
