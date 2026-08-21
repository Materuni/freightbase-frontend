"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, Select, RowActionButton, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { IconInvoice } from "@/components/icons";
import { formatAmountForAPI, maskAmountInput } from "@/lib/amountFormatting";
import { formatClientName } from "@/lib/textFormatting";

interface Deposit {
  id: string;
  cash_request: string | null;
  shipping_line_name: string;
  container_size: number | null;
  amount: string;
  deposit_status: string;
}
interface Lookup { id: string; name: string }

export default function ContainerDeposits() {
  const [items, setItems] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [lines, setLines] = useState<Lookup[]>([]);
  const [open, setOpen] = useState(false);
  const [rollover, setRollover] = useState<Deposit | null>(null);
  const [clearanceFile, setClearanceFile] = useState("");
  const [form, setForm] = useState({ shipping_line: "", container_size: "", amount: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () =>
    api.get("/api/v1/container-deposits/")
      .then((r) => setItems(r.data.results ?? r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  useEffect(() => {
    load();
    api.get("/api/v1/shipping-lines/").then((r) => setLines(r.data.results ?? r.data)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      await api.post("/api/v1/container-deposits/", { ...form, amount: formatAmountForAPI(form.amount) });
      setOpen(false); setForm({ shipping_line: "", container_size: "", amount: "" }); load();
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Couldn't create deposit.");
    } finally { setSaving(false); }
  }

  async function refund(d: Deposit) {
    await api.post(`/api/v1/container-deposits/${d.id}/refund/`).catch(() => {});
    load();
  }

  async function submitRollover(e: React.FormEvent) {
    e.preventDefault();
    if (!rollover || !clearanceFile) return;
    setSaving(true);
    try {
      await api.post(`/api/v1/container-deposits/${rollover.id}/roll_over/`, { clearance_file: clearanceFile });
      setRollover(null); setClearanceFile(""); load();
    } catch (e: any) {
      setErr(e.response?.data?.detail ?? "Rollover failed.");
    } finally { setSaving(false); }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconInvoice /></span> Container deposits</h1>
          <p className="text-sm text-ink-500">Refundable deposits paid to shipping lines.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/settings?tab=shipping-lines" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Manage shipping lines →</Link>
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
                <th className="px-5 py-3">Linked request</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={6} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No container deposits yet.</td></tr>
              )}
              {!loading && items.map((d) => (
                <tr key={d.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5 font-medium text-ink-800">{d.shipping_line_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{d.container_size ? `${d.container_size}ft` : "—"}</td>
                  <td className="px-5 py-3.5 text-ink-700">{Number(d.amount).toLocaleString()}</td>
                  <td className="px-5 py-3.5"><Badge value={d.deposit_status} /></td>
                  <td className="px-5 py-3.5">
                    {d.cash_request ? <Link href={`/cash/${d.cash_request}`} className="text-brand-600 hover:text-brand-700">View</Link> : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {["pending", "paid"].includes(d.deposit_status) && (
                      <div className="flex justify-end gap-2">
                        <RowActionButton tone="ink" onClick={() => { setRollover(d); setClearanceFile(""); setErr(null); }}>Roll over</RowActionButton>
                        <RowActionButton onClick={() => refund(d)}>Refund</RowActionButton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New container deposit"
        subtitle="Record a refundable deposit paid to a shipping line.">
        <form onSubmit={submit} className="space-y-4">
          <Select label="Shipping line" required value={form.shipping_line} onChange={(e) => setForm({ ...form, shipping_line: e.target.value })}>
            <option value="">Select…</option>
            {lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Container size (ft)" type="number" value={form.container_size} onChange={(e) => setForm({ ...form, container_size: e.target.value })} />
            <Field label="Amount" type="text" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: maskAmountInput(e.target.value, "TZS") })} required />
          </div>
          {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!rollover} onClose={() => setRollover(null)} title="Roll over deposit"
        subtitle={rollover ? `Move ${rollover.shipping_line_name} · ${Number(rollover.amount).toLocaleString()} onto a clearance file.` : undefined}>
        <form onSubmit={submitRollover} className="space-y-4">
          <SearchableSelect label="Target clearance file *" value={clearanceFile} onChange={setClearanceFile}
            endpoint="/api/v1/clearance-files/"
            mapItem={(f: any) => {
              const client = formatClientName(f.client_name) || f.client_name;
              return {
                value: f.id,
                label: client ? `${f.file_number} · ${client}` : f.file_number,
                description: client,
              };
            }} />
          {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={() => setRollover(null)}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={!clearanceFile}>Confirm rollover</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
