"use client";
import { parseAmountFromDisplay } from "@/lib/amountFormatting";
import { AmountInput } from "@/components/finance/AmountInput";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, Field, TextArea, Select, RowActionButton, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { errText, money } from "@/components/finance/formatters";
import type { Fine } from "@/components/finance/types";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

export default function FinesPage() {
  const canManage = usePermissions((s) => s.isHeadOfFinance || s.isOwnerOrAdmin);
  const [items, setItems] = useState<Fine[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employee: "", amount: "", currency: "TZS", start_date: "", fine_term_months: "1", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api.get("/api/v1/fines/")
      .then((r) => setItems(apiList(r.data)))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function create() {
    setBusy(true); setError(null);
    try {
      await api.post("/api/v1/fines/", { ...form, amount: parseAmountFromDisplay(form.amount), fine_term_months: Number(form.fine_term_months) });
      setOpen(false);
      load();
    } catch (e) { setError(errText(e, "Could not create fine.")); }
    finally { setBusy(false); }
  }

  async function setStatus(id: string, deduction_status: string) {
    try {
      await api.post(`/api/v1/fines/${id}/deduction-status/`, { deduction_status });
      load();
    } catch (e) { setError(errText(e, "Status update failed.")); }
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-hidden p-0">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>Staff fines</h1>
            <p className={LIST_CARD_SUBTITLE}>Deducted from salary. Pause or cancel a fine without a manual pay action.</p>
          </div>
          {canManage && <Button onClick={() => setOpen(true)}>New fine</Button>}
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Remaining</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Deduction</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={6} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{money(row.remaining_balance, row.currency)}</td>
                <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                <td className="px-4 py-3"><Badge value={row.deduction_status} /></td>
                <td className="px-4 py-3 text-right">
                  {canManage && row.deduction_status !== "cancelled" && (
                    <div className="flex justify-end gap-1">
                      {row.deduction_status !== "paused" && <RowActionButton onClick={() => setStatus(row.id, "paused")}>Pause</RowActionButton>}
                      {row.deduction_status === "paused" && <RowActionButton onClick={() => setStatus(row.id, "active")}>Resume</RowActionButton>}
                      <RowActionButton tone="error" onClick={() => setStatus(row.id, "cancelled")}>Cancel</RowActionButton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-400">No fines.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Create fine">
        <div className="space-y-3">
          <EmployeeSelect value={form.employee} onChange={(employee) => setForm({ ...form, employee })} />
          <AmountInput label="Amount" currency={form.currency || "TZS"} value={form.amount} onValueChange={(amount) => setForm({ ...form, amount })} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            <option>TZS</option><option>USD</option><option>ZMW</option>
          </Select>
          <Field label="Start date" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <Field label="Term (months)" placeholder="e.g. 6" value={form.fine_term_months} onChange={(e) => setForm({ ...form, fine_term_months: e.target.value })} />
          <TextArea label="Description" placeholder="What is this fine for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={create}>Create</Button>
        </div>
      </Modal>
    </div>
  );
}
