"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconCash, IconSearch } from "@/components/icons";

interface CashReq {
  id: string; request_number: string; description: string; category_name: string | null;
  currency: string; amount_requested: string; amount_approved: string; amount_paid: string;
  urgency: string; payment_status: string; requested_by_username: string; approval_status: string;
}
interface Lookup { id: string; name: string }

export default function CashRequests() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<CashReq[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);
  const [providers, setProviders] = useState<Lookup[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ description: "", category: "", service_provider: "", amount_requested: "", urgency: "normal", preferred_payment_method: "cash" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    // Deep-link support for the sidebar's "Create Request" subItem.
    if (searchParams.get("action") === "create") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [actionRow, setActionRow] = useState<CashReq | null>(null);
  const [actionKind, setActionKind] = useState<"approve" | "record_payment" | null>(null);
  const [actionAmount, setActionAmount] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [actionSaving, setActionSaving] = useState(false);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const { data: analytics, loading: analyticsLoading } = useAnalytics();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("approval_status", statusFilter);
    const qs = params.toString();
    return qs ? `/api/v1/cash-requests/?${qs}` : "/api/v1/cash-requests/";
  }, [search, statusFilter]);

  const load = () => api.get(listEndpoint).then((r) => setItems(r.data.results ?? r.data)).catch(() => {});
  useEffect(() => { load(); }, [listEndpoint]);
  useEffect(() => {
    api.get("/api/v1/cash-categories/").then((r) => setCategories(r.data.results ?? r.data)).catch(() => {});
    api.get("/api/v1/cash-service-providers/").then((r) => setProviders(r.data.results ?? r.data)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      await api.post("/api/v1/cash-requests/", form);
      setOpen(false);
      setForm({ description: "", category: "", service_provider: "", amount_requested: "", urgency: "normal", preferred_payment_method: "cash" });
      load();
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Couldn't create request.");
    } finally { setSaving(false); }
  }

  async function reject(row: CashReq) {
    try { await api.post(`/api/v1/cash-requests/${row.id}/reject/`, {}); load(); } catch { /* surfaced via reload if it fails */ }
  }

  function openAction(row: CashReq, kind: "approve" | "record_payment") {
    setActionRow(row); setActionKind(kind);
    setActionAmount(kind === "approve" ? row.amount_requested : "");
    setActionNotes(""); setActionErr(null);
  }

  async function submitAction(e: React.FormEvent) {
    e.preventDefault(); setActionSaving(true); setActionErr(null);
    try {
      if (actionKind === "approve") {
        await api.post(`/api/v1/cash-requests/${actionRow!.id}/approve/`, { amount_approved: actionAmount, notes: actionNotes });
      } else {
        await api.post(`/api/v1/cash-requests/${actionRow!.id}/record_payment/`, { amount: actionAmount });
      }
      setActionRow(null); load();
    } catch (e: any) {
      setActionErr(e.response?.data?.detail ?? "Action failed.");
    } finally { setActionSaving(false); }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconCash /></span> Cash requests</h1>
          <p className="text-sm text-ink-500">Operating cash for fuel, tolls, repairs and office needs.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/cash/deposits" className="text-sm font-semibold text-brand-600 hover:underline">Container deposits →</Link>
          <Button onClick={() => { setErr(null); setOpen(true); }}>+ New request</Button>
        </div>
      </div>

      <div className="mb-6">
        <FeatureAnalytics
          loading={analyticsLoading}
          tiles={analytics ? [
            { label: "Pending approval", value: analytics.kpis.cash_requests_pending, tone: "accent" },
            { label: "Approved total", value: `TZS ${Number(analytics.kpis.cash_amount_approved).toLocaleString()}`, tone: "brand" },
            { label: "Paid out", value: `TZS ${Number(analytics.kpis.cash_amount_paid).toLocaleString()}`, tone: "success" },
            { label: "Deposits held", value: `TZS ${Number(analytics.kpis.container_deposits_held).toLocaleString()}` },
          ] : []}
          breakdown={analytics ? { title: "By approval status", centerLabel: "requests", data: analytics.cash_approval_status } : undefined}
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search by request # or description…"
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm text-ink-700 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-700 outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10">
          <option value="">Status: All</option>
          <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Request</th>
                <th className="px-5 py-3">Requested by</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Approval</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No cash requests yet.</td></tr>
              )}
              {items.map((r) => (
                <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5">
                    <Link href={`/cash/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.request_number}</Link>
                    <div className="text-xs text-ink-500">{r.description}{r.category_name ? ` · ${r.category_name}` : ""}</div>
                  </td>
                  <td className="px-5 py-3.5 text-ink-700">{r.requested_by_username}</td>
                  <td className="px-5 py-3.5 text-ink-700">
                    {r.currency} {Number(r.amount_requested).toLocaleString()}
                    {r.approval_status === "approved" && (
                      <div className="text-xs text-ink-400">approved {Number(r.amount_approved).toLocaleString()}</div>
                    )}
                  </td>
                  <td className="px-5 py-3.5"><Badge value={r.approval_status} /></td>
                  <td className="px-5 py-3.5"><Badge value={r.payment_status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    {r.approval_status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openAction(r, "approve")} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">Approve</button>
                        <button onClick={() => reject(r)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100">Reject</button>
                      </div>
                    )}
                    {r.approval_status === "approved" && r.payment_status !== "paid" && (
                      <button onClick={() => openAction(r, "record_payment")} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">Record payment</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New cash request">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required autoFocus />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">—</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select label="Service provider" value={form.service_provider} onChange={(e) => setForm({ ...form, service_provider: e.target.value })}>
              <option value="">—</option>
              {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount requested" type="number" value={form.amount_requested} onChange={(e) => setForm({ ...form, amount_requested: e.target.value })} required />
            <Select label="Urgency" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
              <option value="normal">Normal</option><option value="urgent">Urgent</option>
            </Select>
          </div>
          <Select label="Preferred payment method" value={form.preferred_payment_method} onChange={(e) => setForm({ ...form, preferred_payment_method: e.target.value })}>
            <option value="cash">Cash</option><option value="bank">Bank transfer</option>
            <option value="cheque">Cheque</option><option value="mobile">Mobile money</option>
          </Select>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Submit request"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!actionRow} onClose={() => setActionRow(null)} title={actionKind === "approve" ? "Approve request" : "Record payment"}>
        <form onSubmit={submitAction} className="space-y-4">
          <Field
            label={actionKind === "approve" ? "Amount to approve" : "Amount paid"}
            type="number" value={actionAmount} onChange={(e) => setActionAmount(e.target.value)} required autoFocus
          />
          {actionKind === "approve" && (
            <Field label="Notes (optional)" value={actionNotes} onChange={(e) => setActionNotes(e.target.value)} />
          )}
          {actionErr && <p className="text-sm text-red-600">{actionErr}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setActionRow(null)}>Cancel</Button>
            <Button type="submit" disabled={actionSaving}>{actionSaving ? "Saving…" : "Confirm"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
