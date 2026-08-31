"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, PageLoader, SummaryItem } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { PaySalaryModal } from "@/components/finance/PaySalaryModal";
import { errText, money } from "@/components/finance/formatters";
import type { Salary } from "@/components/finance/types";

export default function SalaryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [salary, setSalary] = useState<Salary | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get(`/api/v1/salaries/${id}/`).then((r) => setSalary(r.data)).catch(() => setSalary(null));
  useEffect(() => { load(); }, [id]);

  async function post(path: string, body: Record<string, unknown> = {}) {
    setBusy(true); setError(null);
    try {
      await api.post(path, body);
      await load();
    } catch (e) { setError(errText(e, "Action failed.")); }
    finally { setBusy(false); }
  }

  if (!salary) return <PageLoader />;

  return (
    <div className="space-y-4">
      <Link href="/finance/salaries" className="text-sm font-semibold text-brand-600">← Salaries</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{salary.employee_name}</h1>
          <p className="text-sm text-ink-500">{salary.month_display} {salary.year}</p>
        </div>
        <div className="flex gap-2">
          {salary.can_approve && <Button onClick={() => setApproveOpen(true)}>Approve</Button>}
          {salary.can_reject && salary.approval_status === "pending" && <Button variant="ghost" onClick={() => setRejectOpen(true)}>Reject</Button>}
          {salary.can_pay && <Button onClick={() => setPayOpen(true)}>Pay</Button>}
          {salary.can_cancel_payment && <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancel payment</Button>}
          {salary.payment_status !== "paid" && (
            <Button variant="ghost" loading={busy} onClick={() => post(`/api/v1/salaries/${salary.id}/recalculate-deductions/`)}>Recalculate deductions</Button>
          )}
        </div>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
        <SummaryItem label="Base">{money(salary.base_salary, salary.currency)}</SummaryItem>
        <SummaryItem label="Deductions">{money(salary.deductions, salary.currency)}</SummaryItem>
        <SummaryItem label="Bonuses">{money(salary.bonuses, salary.currency)}</SummaryItem>
        <SummaryItem label="Net">{money(salary.total_amount, salary.currency)}</SummaryItem>
        <SummaryItem label="Approval"><Badge value={salary.approval_status} /></SummaryItem>
        <SummaryItem label="Payment"><Badge value={salary.payment_status} /></SummaryItem>
        <SummaryItem label="Method">{salary.payment_method}</SummaryItem>
        <SummaryItem label="Reference">{salary.reference_number || "—"}</SummaryItem>
      </Card>
      <PaySalaryModal open={payOpen} onClose={() => setPayOpen(false)} salary={salary} onDone={load} />
      <ConfirmModal open={approveOpen} onClose={() => setApproveOpen(false)} onConfirm={async () => { await post(`/api/v1/salaries/${salary.id}/approve/`); setApproveOpen(false); }} title="Approve salary" confirmLabel="Approve" loading={busy} />
      <ConfirmModal open={rejectOpen} onClose={() => setRejectOpen(false)} onConfirm={async () => { await post(`/api/v1/salaries/${salary.id}/reject/`); setRejectOpen(false); }} title="Reject salary" variant="danger" confirmLabel="Reject" loading={busy} />
      <ConfirmModal open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={async () => { await post(`/api/v1/salaries/${salary.id}/cancel-payment/`); setCancelOpen(false); }} title="Cancel payment" variant="danger" confirmLabel="Reverse payment" loading={busy} />
    </div>
  );
}
