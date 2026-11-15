"use client";
import { parseAmountFromDisplay } from "@/lib/amountFormatting";
import { AmountInput } from "@/components/finance/AmountInput";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Badge, Field, TextArea, Select, RowActionButton, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { BranchPicker } from "@/components/BranchPicker";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { errText, money } from "@/components/finance/formatters";
import { formatDisplayLabel } from "@/lib/textFormatting";
import type { Loan } from "@/components/finance/types";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";
import { usePaymentKey } from "@/lib/paymentKey";

const LEVELS = ["guarantor", "hod", "accountant", "management"] as const;

export default function LoansPage() {
  const [items, setItems] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ employee: "", guarantor: "", amount: "", currency: "TZS", start_date: "", loan_term_months: "6", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [act, setAct] = useState<{ loan: Loan; level: typeof LEVELS[number]; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const [payLoan, setPayLoan] = useState<Loan | null>(null);
  const payKey = usePaymentKey(payLoan?.id ?? null);
  const [branch, setBranch] = useState<string | null>(null);

  const load = () =>
    api.get("/api/v1/loans/")
      .then((r) => setItems(apiList(r.data)))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function create() {
    setBusy(true); setError(null);
    try {
      await api.post("/api/v1/loans/", { ...form, amount: parseAmountFromDisplay(form.amount), loan_term_months: Number(form.loan_term_months) });
      setCreateOpen(false);
      load();
    } catch (e) { setError(errText(e, "Could not create loan.")); }
    finally { setBusy(false); }
  }

  async function decide() {
    if (!act) return;
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${act.loan.id}/approve/`, { level: act.level, action: act.action, comment });
      setAct(null); setComment("");
      load();
    } catch (e) { setError(errText(e, "Approval failed.")); }
    finally { setBusy(false); }
  }

  async function disburse() {
    if (!payLoan || !branch) { setError("Pick a branch."); return; }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${payLoan.id}/pay/`, { branch, payment_method: "cash", idempotency_key: payKey });
      setPayLoan(null);
      load();
    } catch (e) { setError(errText(e, "Disbursement failed.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-hidden p-0">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>Staff loans</h1>
            <p className={LIST_CARD_SUBTITLE}>Four-stage approval: guarantor → HOD → accountant → management.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>New loan</Button>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Guarantor</th>
              <th className="px-4 py-3">Chain</th>
              <th className="px-4 py-3">Repayment</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={6} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{row.guarantor_name || "—"}</td>
                <td className="px-4 py-3 text-xs">
                  G {formatDisplayLabel(row.guarantor_approval_status)} · H {formatDisplayLabel(row.hod_approval_status)} · A {formatDisplayLabel(row.accountant_approval_status)} · M {formatDisplayLabel(row.final_approval_status)}
                </td>
                <td className="px-4 py-3"><Badge value={row.repayment_status} /></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link href={`/finance/loans/${row.id}`} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold">View</Link>
                    {LEVELS.map((level) => row.can_approve_at?.[level] ? (
                      <RowActionButton key={level} onClick={() => setAct({ loan: row, level, action: "approve" })}>{level}</RowActionButton>
                    ) : null)}
                    {row.can_pay && <RowActionButton onClick={() => setPayLoan(row)}>Disburse</RowActionButton>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-400">No loans yet.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Request loan">
        <div className="space-y-3">
          <EmployeeSelect value={form.employee} onChange={(employee) => setForm({ ...form, employee })} />
          <EmployeeSelect label="Guarantor" value={form.guarantor} onChange={(guarantor) => setForm({ ...form, guarantor })} />
          <AmountInput label="Amount" currency={form.currency || "TZS"} value={form.amount} onValueChange={(amount) => setForm({ ...form, amount })} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            <option>TZS</option><option>USD</option><option>ZMW</option>
          </Select>
          <Field label="Start date" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <Field label="Term (months)" placeholder="e.g. 12" value={form.loan_term_months} onChange={(e) => setForm({ ...form, loan_term_months: e.target.value })} />
          <TextArea label="Description" placeholder="What is this loan for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={create}>Create</Button>
        </div>
      </Modal>

      <ConfirmModal
        open={!!act}
        onClose={() => setAct(null)}
        onConfirm={decide}
        title={`${act?.action === "reject" ? "Reject" : "Approve"} at ${act?.level}`}
        subtitle={act?.loan.employee_name}
        confirmLabel={act?.action === "reject" ? "Reject" : "Approve"}
        variant={act?.action === "reject" ? "danger" : "primary"}
        loading={busy}
      >
        <TextArea label="Comment" placeholder="Add a note with your decision (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
        {act?.action === "approve" && (
          <button type="button" className="mt-2 text-sm text-error-600" onClick={() => setAct(act ? { ...act, action: "reject" } : null)}>Reject instead</button>
        )}
      </ConfirmModal>

      <Modal open={!!payLoan} onClose={() => setPayLoan(null)} title="Disburse loan">
        <p className="mb-3 text-sm text-ink-500">{payLoan?.employee_name} · {payLoan ? money(payLoan.amount, payLoan.currency) : ""}</p>
        <BranchPicker value={branch} onChange={setBranch} label="Paying branch" required />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPayLoan(null)}>Cancel</Button>
          <Button loading={busy} onClick={disburse}>Disburse</Button>
        </div>
      </Modal>
    </div>
  );
}
