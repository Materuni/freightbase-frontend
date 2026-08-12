"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, Select, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { IconInvoice } from "@/components/icons";

interface Deposit {
  id: string; shipping_line_name: string; container_size: number | null;
  amount: string; deposit_status: string;
}
interface Lookup { id: string; name: string }

export default function ContainerDeposits() {
  const [items, setItems] = useState<Deposit[]>([]);
  const [lines, setLines] = useState<Lookup[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ shipping_line: "", container_size: "", amount: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get("/api/v1/container-deposits/").then((r) => setItems(r.data.results ?? r.data)).catch(() => {});
  useEffect(() => {
    load();
    api.get("/api/v1/shipping-lines/").then((r) => setLines(r.data.results ?? r.data)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      await api.post("/api/v1/container-deposits/", form);
      setOpen(false); setForm({ shipping_line: "", container_size: "", amount: "" }); load();
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Couldn't create deposit.");
    } finally { setSaving(false); }
  }

  async function act(d: Deposit, action: "refund" | "roll_over") {
    await api.post(`/api/v1/container-deposits/${d.id}/${action}/`).catch(() => {});
    load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:underline">← Cash requests</Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconInvoice /></span> Container deposits</h1>
          <p className="text-sm text-ink-500">Refundable deposits paid to shipping lines.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/cash/lookups" className="text-sm font-semibold text-brand-600 hover:underline">Manage shipping lines →</Link>
          <Button onClick={() => { setErr(null); setOpen(true); }}>+ New deposit</Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Shipping line</th>
                <th className="px-5 py-3">Size</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-ink-400">No container deposits yet.</td></tr>
              )}
              {items.map((d) => (
                <tr key={d.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5 font-medium text-ink-800">{d.shipping_line_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{d.container_size ? `${d.container_size}ft` : "—"}</td>
                  <td className="px-5 py-3.5 text-ink-700">{Number(d.amount).toLocaleString()}</td>
                  <td className="px-5 py-3.5"><Badge value={d.deposit_status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    {["pending", "paid"].includes(d.deposit_status) && (
                      <div className="flex justify-end gap-2">
                        <RowActionButton tone="ink" onClick={() => act(d, "roll_over")}>Roll over</RowActionButton>
                        <RowActionButton onClick={() => act(d, "refund")}>Refund</RowActionButton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New container deposit" icon={<IconInvoice className="h-4 w-4" />}>
        <form onSubmit={submit} className="space-y-4">
          <Select label="Shipping line" required value={form.shipping_line} onChange={(e) => setForm({ ...form, shipping_line: e.target.value })}>
            <option value="">Select…</option>
            {lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Container size (ft)" type="number" value={form.container_size} onChange={(e) => setForm({ ...form, container_size: e.target.value })} />
            <Field label="Amount" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          </div>
          {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
