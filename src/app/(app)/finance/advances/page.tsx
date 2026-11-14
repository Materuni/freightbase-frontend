"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, Field, TextArea, Select, RowActionButton, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { BranchPicker } from "@/components/BranchPicker";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { errText, money } from "@/components/finance/formatters";
import type { Advance } from "@/components/finance/types";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

export default function AdvancesPage() {
  const perms = usePermissions();
  const canPay = perms.isFinance;
  const canApprove = perms.isOwnerOrAdmin;
  const [items, setItems] = useState<Advance[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employee: "", amount: "", currency: "TZS", request_date: "", description: "" });
  const [payId, setPayId] = useState<string | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api.get("/api/v1/advance-salary-requests/")
      .then((r) => setItems(apiList(r.data)))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function create() {
    setBusy(true); setError(null);
    try {
      await api.post("/api/v1/advance-salary-requests/", form);
      setOpen(false);
      load();
    } catch (e) { setError(errText(e, "Could not request advance.")); }
    finally { setBusy(false); }
  }

  async function decide(id: string, action: "approve" | "reject") {
    try {
      await api.post(`/api/v1/advance-salary-requests/${id}/${action}/`, { comment: action });
      load();
    } catch (e) { setError(errText(e, "Decision failed.")); }
  }

  async function markPaid() {
    if (!payId) return;
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/advance-salary-requests/${payId}/mark-paid/`, { branch });
      setPayId(null);
      load();
    } catch (e) { setError(errText(e, "Payment failed.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-hidden p-0">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>Salary advances</h1>
            <p className={LIST_CARD_SUBTITLE}>Deducted in the month they are issued, once paid.</p>
          </div>
          <Button onClick={() => setOpen(true)}>Request advance</Button>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Approval</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Deducted</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={7} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{row.request_date}</td>
                <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                <td className="px-4 py-3">{row.is_deducted ? "Yes" : "No"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    {canApprove && row.approval_status === "pending" && (
                      <>
                        <RowActionButton onClick={() => decide(row.id, "approve")}>Approve</RowActionButton>
                        <RowActionButton tone="error" onClick={() => decide(row.id, "reject")}>Reject</RowActionButton>
                      </>
                    )}
                    {canPay && row.approval_status === "approved" && row.payment_status !== "paid" && (
                      <RowActionButton onClick={() => setPayId(row.id)}>Mark paid</RowActionButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-ink-400">No advances.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Request advance">
        <div className="space-y-3">
          <EmployeeSelect value={form.employee} onChange={(employee) => setForm({ ...form, employee })} />
          <Field label="Amount" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            <option>TZS</option><option>USD</option><option>ZMW</option>
          </Select>
          <Field label="Request date" type="date" value={form.request_date} onChange={(e) => setForm({ ...form, request_date: e.target.value })} />
          <TextArea label="Description" placeholder="What is this advance for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={create}>Submit</Button>
        </div>
      </Modal>
      <Modal open={!!payId} onClose={() => setPayId(null)} title="Mark advance paid">
        <BranchPicker value={branch} onChange={setBranch} label="Branch" />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPayId(null)}>Cancel</Button>
          <Button loading={busy} onClick={markPaid}>Mark paid</Button>
        </div>
      </Modal>
    </div>
  );
}
