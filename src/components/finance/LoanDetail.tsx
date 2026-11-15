"use client";
import { formatAmountForDisplay, parseAmountFromDisplay } from "@/lib/amountFormatting";
import { AmountInput } from "@/components/finance/AmountInput";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, PageLoader, SummaryItem, TextArea, Field, Select } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { BranchPicker } from "@/components/BranchPicker";
import { Modal } from "@/components/Modal";
import { errText, money } from "@/components/finance/formatters";
import type { Loan } from "@/components/finance/types";
import { usePaymentKey } from "@/lib/paymentKey";

const LEVELS = ["guarantor", "hod", "accountant", "management"] as const;

export function LoanDetail({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  const { id } = useParams<{ id: string }>();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [act, setAct] = useState<{ level: typeof LEVELS[number]; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const canFinance = usePermissions((s) => s.isFinance || s.isOwnerOrAdmin);
  const payKey = usePaymentKey(payOpen);
  const [editOpen, setEditOpen] = useState(false);
  const [branch, setBranch] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState({ amount: "", start_date: "", loan_term_months: "", description: "" });

  const load = () => api.get(`/api/v1/loans/${id}/`).then((r) => setLoan(r.data)).catch(() => setLoan(null));
  useEffect(() => { load(); }, [id]);

  const canEdit = loan?.guarantor_approval_status === "pending";

  async function decide() {
    if (!act || !loan) return;
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${loan.id}/approve/`, { level: act.level, action: act.action, comment });
      setAct(null); setComment("");
      load();
    } catch (e) { setError(errText(e, "Failed.")); }
    finally { setBusy(false); }
  }

  async function cancelDisbursement() {
    if (!cancelReason.trim()) { setError("Give the reason for cancelling."); return; }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${loan!.id}/cancel-payment/`, { reason: cancelReason.trim() });
      setCancelOpen(false);
      load();
    } catch (e: any) {
      setError(errText(e, "Couldn't cancel the disbursement."));
      setCancelOpen(false);
    } finally { setBusy(false); }
  }

  async function disburse() {
    if (!loan || !branch) return;
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${loan.id}/pay/`, { branch, payment_method: "cash", idempotency_key: payKey });
      setPayOpen(false);
      load();
    } catch (e) { setError(errText(e, "Disbursement failed.")); }
    finally { setBusy(false); }
  }

  async function saveEdit() {
    if (!loan) return;
    setBusy(true); setError(null);
    try {
      await api.patch(`/api/v1/loans/${loan.id}/`, {
        amount: parseAmountFromDisplay(edit.amount), start_date: edit.start_date,
        loan_term_months: Number(edit.loan_term_months), description: edit.description,
      });
      setEditOpen(false);
      load();
    } catch (e) { setError(errText(e, "Could not save.")); }
    finally { setBusy(false); }
  }

  if (!loan) return <PageLoader />;

  // A mistaken disbursement can be reversed until repayments are recorded.
  const canCancelDisbursement = canFinance && loan.payment_status === "paid" && loan.repayment_status === "not_paid";

  return (
    <div className="space-y-4">
      <Link href={backHref} className="text-sm font-semibold text-brand-600">← {backLabel}</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{loan.employee_name}</h1>
          <p className="text-sm text-ink-500">{money(loan.amount, loan.currency)} · {loan.loan_term_months} months</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Button variant="ghost" onClick={() => {
              setEdit({
                amount: formatAmountForDisplay(loan.amount, loan.currency || "TZS"), start_date: loan.start_date,
                loan_term_months: String(loan.loan_term_months), description: loan.description || "",
              });
              setEditOpen(true);
            }}>Edit</Button>
          )}
          {LEVELS.map((level) => loan.can_approve_at?.[level] ? (
            <Button key={level} onClick={() => setAct({ level, action: "approve" })}>Approve as {level}</Button>
          ) : null)}
          {loan.can_pay && <Button onClick={() => setPayOpen(true)}>Disburse</Button>}
          {canCancelDisbursement && (
            <Button variant="secondary" onClick={() => { setCancelReason(""); setCancelOpen(true); }}>Cancel disbursement</Button>
          )}
        </div>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-3">
        <SummaryItem label="Guarantor">{loan.guarantor_name || "—"}</SummaryItem>
        <SummaryItem label="Remaining">{money(loan.remaining_balance, loan.currency)}</SummaryItem>
        <SummaryItem label="Monthly">{money(loan.monthly_payment, loan.currency)}</SummaryItem>
        <SummaryItem label="Guarantor"><Badge value={loan.guarantor_approval_status} /></SummaryItem>
        <SummaryItem label="HOD"><Badge value={loan.hod_approval_status} /></SummaryItem>
        <SummaryItem label="Accountant"><Badge value={loan.accountant_approval_status} /></SummaryItem>
        <SummaryItem label="Management"><Badge value={loan.final_approval_status} /></SummaryItem>
        <SummaryItem label="Disbursement"><Badge value={loan.payment_status} /></SummaryItem>
        <SummaryItem label="Repayment"><Badge value={loan.repayment_status} /></SummaryItem>
      </Card>
      {loan.description && <Card className="p-4 text-sm text-ink-600">{loan.description}</Card>}
      <ConfirmModal open={!!act} onClose={() => setAct(null)} onConfirm={decide} title={`${act?.action} as ${act?.level}`} confirmLabel={act?.action === "reject" ? "Reject" : "Approve"} variant={act?.action === "reject" ? "danger" : "primary"} loading={busy}>
        <TextArea label="Comment" placeholder="Add a note with your decision (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
        {act?.action === "approve" && <button type="button" className="mt-2 text-sm text-error-600" onClick={() => setAct(act ? { ...act, action: "reject" } : null)}>Reject instead</button>}
      </ConfirmModal>
      <ConfirmModal open={cancelOpen} onClose={() => !busy && setCancelOpen(false)} onConfirm={cancelDisbursement}
        title="Cancel disbursement" variant="danger" confirmLabel="Cancel disbursement" loading={busy}
        subtitle="Reverses the disbursement: cash or mobile money goes back to the branch it came from, and the loan returns to approved-but-unpaid."
        question="The reversal is kept on the branch ledger. Continue?">
        <TextArea label="Reason" required placeholder="e.g. Disbursed to the wrong employee" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
      </ConfirmModal>
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Disburse loan">
        <BranchPicker value={branch} onChange={setBranch} label="Paying branch" required />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPayOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={disburse}>Disburse</Button>
        </div>
      </Modal>
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit loan">
        <div className="space-y-3">
          <AmountInput label="Amount" currency={loan.currency || "TZS"} value={edit.amount} onValueChange={(amount) => setEdit({ ...edit, amount })} />
          <Field label="Start date" type="date" value={edit.start_date} onChange={(e) => setEdit({ ...edit, start_date: e.target.value })} />
          <Field label="Term (months)" placeholder="e.g. 12" value={edit.loan_term_months} onChange={(e) => setEdit({ ...edit, loan_term_months: e.target.value })} />
          <Select label="Currency" value={loan.currency} disabled><option>{loan.currency}</option></Select>
          <TextArea label="Description" placeholder="What is this loan for?" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={saveEdit}>Save</Button>
        </div>
      </Modal>
    </div>
  );
}
