"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { useAuth } from "@/lib/auth";
import { Button, Card, Badge, Field, TextArea, Select, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { resolveMyUserId } from "@/components/finance/me";
import { errText, money } from "@/components/finance/formatters";
import type { Advance } from "@/components/finance/types";

export default function MyAdvancesPage() {
  const email = useAuth((s) => s.email);
  const [items, setItems] = useState<Advance[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", currency: "TZS", request_date: "", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const me = await resolveMyUserId(email);
    const r = await api.get("/api/v1/advance-salary-requests/");
    const all = apiList<Advance>(r.data);
    setItems(me ? all.filter((row) => row.employee === me) : []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch((e) => { setError(errText(e, "Could not load advances.")); setLoading(false); });
  }, [email]);

  async function create() {
    setBusy(true); setError(null);
    try {
      const employee = await resolveMyUserId(email);
      if (!employee) { setError("Could not resolve your employee record."); return; }
      await api.post("/api/v1/advance-salary-requests/", { ...form, employee });
      setOpen(false);
      await load();
    } catch (e) { setError(errText(e, "Could not request advance.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <Link href="/account" className="text-sm font-semibold text-brand-600">← Account</Link>
          <h1 className="mt-2 text-2xl font-bold">My advances</h1>
          <p className="text-sm text-ink-500">Salary advances you requested. Deducted in the month they are paid.</p>
        </div>
        <Button onClick={() => setOpen(true)}>Request advance</Button>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Approval</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Deducted</th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={5} />}
            {!loading && items.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{row.request_date}</td>
                <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                <td className="px-4 py-3">{row.is_deducted ? "Yes" : "No"}</td>
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-400">You have no advances.</td></tr>}
          </tbody>
        </table>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Request advance">
        <div className="space-y-3">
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
    </div>
  );
}
