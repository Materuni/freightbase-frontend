"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, Avatar, Tag, RowActionButton } from "@/components/primitives";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { usePermissions } from "@/lib/permissions";
import { IconCash, IconSearch, IconCheck } from "@/components/icons";
import { ApprovalModal } from "@/components/cash/ApprovalModal";
import { PayModal } from "@/components/cash/PayModal";
import { BulkPayModal } from "@/components/cash/BulkPayModal";
import { CreateRequestModal } from "@/components/cash/CreateRequestModal";
import { money } from "@/components/cash/money";
import { nextRequiredLevel, CLASSIFICATION_TAGS, type CashRequest } from "@/components/cash/types";

const PAYMENT_METHOD_LABEL: Record<string, string> = { cash: "Cash", bank: "Bank", cheque: "Cheque", mobile: "Mobile" };

export default function CashRequests() {
  const searchParams = useSearchParams();
  const isOwner = usePermissions((s) => s.isOwner);
  const isHOD = usePermissions((s) => s.isHOD);
  const isFinance = usePermissions((s) => s.isFinance);
  const canDecide = isOwner || isHOD || isFinance;

  const [items, setItems] = useState<CashRequest[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("action") === "create") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [approvalRow, setApprovalRow] = useState<CashRequest | null>(null);
  const [payRow, setPayRow] = useState<CashRequest | null>(null);
  const [bulkPayOpen, setBulkPayOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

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
  useEffect(() => { load(); setSelected(new Set()); }, [listEndpoint]);

  // Payable = approved, not yet fully paid. Bulk-pay requires one currency
  // per batch (backend BulkPaymentBatch.pay rejects a mismatch), so once
  // something is selected, further selection is limited to its currency.
  const payable = items.filter((r) => r.approval_status === "approved" && r.payment_status !== "paid");
  const selectedRows = items.filter((r) => selected.has(r.id));
  const selectionCurrency = selectedRows[0]?.currency;
  const canBulkPay = isFinance || (isOwner && selectedRows.every((r) => r.preferred_payment_method === "bank"));

  function toggleRow(row: CashRequest) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(row.id)) { next.delete(row.id); return next; }
      if (selectionCurrency && row.currency !== selectionCurrency) return next; // currency mismatch — ignore
      next.add(row.id);
      return next;
    });
  }
  function toggleAll() {
    const eligible = selectionCurrency ? payable.filter((r) => r.currency === selectionCurrency) : payable;
    const allSelected = eligible.length > 0 && eligible.every((r) => selected.has(r.id));
    setSelected(allSelected ? new Set() : new Set(eligible.map((r) => r.id)));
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
          <Button onClick={() => setOpen(true)}>+ New request</Button>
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

        {selected.size > 0 && (
          <div className="ml-auto flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-2">
            <span className="text-sm font-semibold text-brand-700">{selected.size} selected</span>
            <button onClick={() => setSelected(new Set())} className="text-xs font-medium text-brand-600 hover:underline">Clear</button>
            {canBulkPay && (
              <Button className="!py-1.5" onClick={() => setBulkPayOpen(true)}>Pay selected</Button>
            )}
          </div>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="w-10 px-5 py-3">
                  <Checkbox checked={payable.length > 0 && payable.every((r) => selected.has(r.id))} onChange={toggleAll} />
                </th>
                <th className="px-5 py-3">Request</th>
                <th className="px-5 py-3">Approval</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Requested by</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-10 text-center text-ink-400">No cash requests yet.</td></tr>
              )}
              {items.map((r) => {
                const eligible = r.approval_status === "approved" && r.payment_status !== "paid" && (!selectionCurrency || r.currency === selectionCurrency);
                const level = nextRequiredLevel(r);
                const canPay = isFinance || (isOwner && r.preferred_payment_method === "bank");
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="px-5 py-3.5">
                      {r.approval_status === "approved" && r.payment_status !== "paid" && (
                        <Checkbox checked={selected.has(r.id)} onChange={() => toggleRow(r)} disabled={!eligible} />
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link href={`/cash/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.request_number}</Link>
                      <div className="text-xs text-ink-500">{r.description}{r.category_name ? ` · ${r.category_name}` : ""}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.urgency === "urgent" && <Tag tone="warning">Urgent</Tag>}
                        {CLASSIFICATION_TAGS.filter((t) => r[t.key]).map((t) => <Tag key={t.key}>{t.label}</Tag>)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge value={r.approval_status} />
                      {level && r.required_approval_levels > 1 && (
                        <div className="mt-1 text-[11px] text-ink-400">Level {level} of {r.required_approval_levels}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Badge value={r.payment_status} />
                        {r.payment_status !== "paid" && (
                          <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">{PAYMENT_METHOD_LABEL[r.preferred_payment_method]}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-700">
                      <div className="font-medium">{money(r.amount_requested, r.currency)}</div>
                      {r.approval_status === "approved" && (
                        <div className="text-xs text-ink-400">approved {money(r.amount_approved, r.currency)}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Avatar name={r.requested_by_username} />
                        <span className="text-ink-700">{r.requested_by_username}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-500">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        {r.approval_status === "pending" && canDecide && (
                          <RowActionButton onClick={() => setApprovalRow(r)}>Decide</RowActionButton>
                        )}
                        {r.approval_status === "approved" && r.payment_status !== "paid" && canPay && (
                          <RowActionButton onClick={() => setPayRow(r)}>Pay</RowActionButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <CreateRequestModal open={open} onClose={() => setOpen(false)} onDone={load} />

      <ApprovalModal open={!!approvalRow} onClose={() => setApprovalRow(null)} request={approvalRow} onDone={load} />
      <PayModal open={!!payRow} onClose={() => setPayRow(null)} request={payRow} onDone={load} />
      <BulkPayModal open={bulkPayOpen} onClose={() => setBulkPayOpen(false)} requests={selectedRows} onDone={() => { load(); setSelected(new Set()); }} />
    </div>
  );
}

function Checkbox({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onChange} disabled={disabled}
      className={`flex h-4 w-4 items-center justify-center rounded border-[1.5px] transition disabled:cursor-not-allowed disabled:opacity-30 ${
        checked ? "border-brand-600 bg-brand-600" : "border-ink-300 bg-white hover:border-brand-400"}`}>
      {checked && <IconCheck className="h-3 w-3 text-white" />}
    </button>
  );
}
