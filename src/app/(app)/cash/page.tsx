"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { useList } from "@/lib/useList";
import { Button, Card, Badge } from "@/components/primitives";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { BranchPicker } from "@/components/BranchPicker";
import { IconCash, IconSearch, IconCheck } from "@/components/icons";
import { BulkPayModal } from "@/components/cash/BulkPayModal";
import { money } from "@/components/cash/money";
import type { CashRequest } from "@/components/cash/types";

const PAYMENT_METHOD_CHIP: Record<string, string> = { cash: "Cash", bank: "Bank", cheque: "Chq", mobile: "Mob" };

type ListTab = "all" | "my" | "pending" | "paid" | "not_paid" | "rejected";

function truncateCategory(value: string | null | undefined, max = 12) {
  if (!value) return "—";
  return value.length > max ? `${value.slice(0, max)}…` : value;
}
export default function CashRequests() {
  const email = useAuth((s) => s.email);
  const canSeeAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const isOwner = usePermissions((s) => s.isOwner);
  const isFinance = usePermissions((s) => s.isFinance);

  const [items, setItems] = useState<CashRequest[]>([]);
  const [tab, setTab] = useState<ListTab>("all");
  const [bulkPayOpen, setBulkPayOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { items: categories } = useList<{ id: string; name: string }>("/api/v1/cash-categories/");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState<string | null>(null);

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (tab === "pending") params.set("approval_status", "pending");
    if (tab === "rejected") params.set("approval_status", "rejected");
    if (tab === "paid") params.set("payment_status", "paid");
    if (tab === "not_paid") params.set("payment_status", "not_paid");
    if (paymentFilter) params.set("payment_status", paymentFilter);
    if (categoryFilter) params.set("category", categoryFilter);
    const qs = params.toString();
    return qs ? `/api/v1/cash-requests/?${qs}` : "/api/v1/cash-requests/";
  }, [search, tab, paymentFilter, categoryFilter]);

  const load = () => api.get(listEndpoint).then((r) => setItems(r.data.results ?? r.data)).catch(() => {});
  useEffect(() => { load(); setSelected(new Set()); }, [listEndpoint]);

  const displayed = useMemo(() => {
    let rows = items;
    if (tab === "my" && email) rows = rows.filter((r) => r.requested_by_email === email);
    if (tab === "all") rows = rows.filter((r) => r.approval_status !== "rejected" && r.status === "active");
    if (tab === "pending") rows = rows.filter((r) => r.status === "active");
    if (branchFilter) rows = rows.filter((r) => r.branch === branchFilter);
    return rows;
  }, [items, tab, email, branchFilter]);

  const counts = useMemo(() => ({
    all: items.filter((r) => r.approval_status !== "rejected" && r.status === "active").length,
    my: email ? items.filter((r) => r.requested_by_email === email && r.approval_status !== "rejected" && r.status === "active").length : 0,
    pending: items.filter((r) => r.approval_status === "pending" && r.status === "active").length,
    paid: items.filter((r) => r.payment_status === "paid").length,
    not_paid: items.filter((r) => r.payment_status === "not_paid" && r.approval_status === "approved").length,
    rejected: items.filter((r) => r.approval_status === "rejected").length,
  }), [items, email]);

  const payable = displayed.filter((r) => r.approval_status === "approved" && r.payment_status !== "paid");
  const selectedRows = displayed.filter((r) => selected.has(r.id));
  const selectionCurrency = selectedRows[0]?.currency;
  const canBulkPay = isFinance || (isOwner && selectedRows.every((r) => r.preferred_payment_method === "bank"));

  function toggleRow(row: CashRequest) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(row.id)) { next.delete(row.id); return next; }
      if (selectionCurrency && row.currency !== selectionCurrency) return next;
      next.add(row.id);
      return next;
    });
  }
  function toggleAll() {
    const eligible = selectionCurrency ? payable.filter((r) => r.currency === selectionCurrency) : payable;
    const allSelected = eligible.length > 0 && eligible.every((r) => selected.has(r.id));
    setSelected(allSelected ? new Set() : new Set(eligible.map((r) => r.id)));
  }

  const tabs: { key: ListTab; label: string; count: number }[] = canSeeAll
    ? [
        { key: "all", label: "All requests", count: counts.all },
        { key: "my", label: "My requests", count: counts.my },
        { key: "pending", label: "Pending", count: counts.pending },
        { key: "paid", label: "Paid", count: counts.paid },
        { key: "rejected", label: "Rejected", count: counts.rejected },
      ]
    : [
        { key: "all", label: "All", count: counts.all },
        { key: "pending", label: "Pending", count: counts.pending },
        { key: "paid", label: "Paid", count: counts.paid },
        { key: "not_paid", label: "Not paid", count: counts.not_paid },
        { key: "rejected", label: "Rejected", count: counts.rejected },
      ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconCash /></span> Cash requests</h1>
          <p className="text-sm text-ink-500">Manage and track cash requests across your workspace.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/cash/insights" className="text-sm font-semibold text-brand-600 hover:underline">Insights →</Link>
          <Link href="/cash/deposits" className="text-sm font-semibold text-brand-600 hover:underline">Deposits →</Link>
          <Link href="/cash/create"><Button>+ New request</Button></Link>
        </div>
      </div>

      {canSeeAll && <div className="mb-6"><BranchBalancesCard /></div>}

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search requests, names, categories…"
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10" />
        </div>
        <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none">
          <option value="">Payment: All</option>
          <option value="not_paid">Not paid</option>
          <option value="partially_paid">Partially paid</option>
          <option value="paid">Paid</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none">
          <option value="">Category: All</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {canSeeAll && (
          <div className="min-w-[12rem]">
            <BranchPicker label="Payment branch" value={branchFilter} onChange={(id) => setBranchFilter(id || null)} onlyAccessible={false} />
          </div>
        )}
        {selected.size > 0 && (
          <div className="ml-auto flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-2">
            <span className="text-sm font-semibold text-brand-700">{selected.size} selected</span>
            <button onClick={() => setSelected(new Set())} className="text-xs font-medium text-brand-600 hover:underline">Clear</button>
            {canBulkPay && <Button className="!py-1.5" onClick={() => setBulkPayOpen(true)}>Pay selected</Button>}
          </div>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="w-10 px-4 py-3">
                  <Checkbox checked={payable.length > 0 && payable.every((r) => selected.has(r.id))} onChange={toggleAll} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">Category</th>
                <th className="whitespace-nowrap px-4 py-3">Approval</th>
                <th className="whitespace-nowrap px-4 py-3">Payment</th>
                <th className="whitespace-nowrap px-4 py-3">Amount</th>
                <th className="whitespace-nowrap px-4 py-3">Requested by</th>
                <th className="whitespace-nowrap px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {displayed.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">No cash requests match.</td></tr>
              )}
              {displayed.map((r) => {
                const eligible = r.approval_status === "approved" && r.payment_status !== "paid" && (!selectionCurrency || r.currency === selectionCurrency);
                const categoryLabel = truncateCategory(r.category_name);
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      {r.approval_status === "approved" && r.payment_status !== "paid" && (
                        <Checkbox checked={selected.has(r.id)} onChange={() => toggleRow(r)} disabled={!eligible} />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex max-w-[12ch] items-center gap-1.5">
                        <Link
                          href={`/cash/${r.id}`}
                          className="truncate text-sm font-semibold text-brand-600 hover:underline"
                          title={r.category_name ?? r.request_number}
                        >
                          {categoryLabel}
                        </Link>
                        {r.is_iou_request && (
                          <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800" title="IOU request">IOU</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge value={r.approval_status} />
                        {r.approval_status === "pending" && r.urgency === "urgent" && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">Urgent</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge value={r.payment_status} />
                        {r.payment_status !== "paid" && r.preferred_payment_method && (
                          <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500">
                            {PAYMENT_METHOD_CHIP[r.preferred_payment_method] ?? r.preferred_payment_method}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink-800">
                      {money(r.amount_requested, r.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={r.requested_by_email}>
                      {r.requested_by_name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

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
