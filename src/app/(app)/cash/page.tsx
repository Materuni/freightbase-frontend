"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePermissions } from "@/lib/permissions";
import { DEFAULT_PAGE_SIZE, useList, usePagedList } from "@/lib/useList";
import { stripFilterParams, usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Button, Card, Badge, TableSkeletonRows } from "@/components/primitives";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { BranchPicker } from "@/components/BranchPicker";
import { IconCash, IconCheck } from "@/components/icons";
import { BulkPayModal } from "@/components/cash/BulkPayModal";
import { money } from "@/components/cash/money";
import type { CashRequest } from "@/components/cash/types";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass, FilterDateRange, FilterField } from "@/components/ListFiltersCollapse";
import { formatCashCategoryLabel, truncateCashCategoryForTable } from "@/lib/textFormatting";

const PAYMENT_METHOD_CHIP: Record<string, string> = { cash: "Cash", bank: "Bank", cheque: "Chq", mobile: "Mob" };
const CASH_FILTERS_KEY = "shehena.cash.filters.v1";

type ListTab = "all" | "my" | "pending" | "paid" | "not_paid" | "rejected";

export default function CashRequests() {
  const canSeeAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);

  const [tab, setTab] = useState<ListTab>("all");
  const [bulkPayOpen, setBulkPayOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const { items: categories } = useList<{ id: string; name: string }>("/api/v1/cash-categories/?page_size=100");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters, ready: filtersReady } = usePersistedFilters(CASH_FILTERS_KEY);

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const tabParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (tab === "all") params.exclude_rejected = "true";
    if (tab === "my") { params.mine = "true"; params.exclude_rejected = "true"; }
    if (tab === "pending") params.approval_status = "pending";
    if (tab === "rejected") params.approval_status = "rejected";
    if (tab === "paid") params.payment_status = "paid";
    if (tab === "not_paid") params.payment_status = "not_paid";
    return params;
  }, [tab]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    for (const [k, v] of Object.entries(stripFilterParams(filters))) {
      if (k in tabParams) continue;
      params.set(k, v);
    }
    for (const [k, v] of Object.entries(tabParams)) params.set(k, v);
    const qs = params.toString();
    return qs ? `/api/v1/cash-requests/?${qs}` : "/api/v1/cash-requests/";
  }, [search, filters, tabParams]);

  useEffect(() => { setPage(1); }, [listEndpoint]);

  const { items, count, loading, reload: reloadList } = usePagedList<CashRequest>(listEndpoint, page, pageSize, filtersReady);
  const [countsRev, setCountsRev] = useState(0);
  const reload = useCallback(() => {
    reloadList();
    setCountsRev((n) => n + 1);
  }, [reloadList]);
  useEffect(() => { setSelected(new Set()); }, [listEndpoint, page, pageSize]);

  const tabCountSpecs = useMemo((): TabCountSpec[] => (
    canSeeAll
      ? [
          { key: "all", params: { exclude_rejected: "true" } },
          { key: "my", params: { mine: "true", exclude_rejected: "true" } },
          { key: "pending", params: { approval_status: "pending" } },
          { key: "paid", params: { payment_status: "paid" } },
          { key: "rejected", params: { approval_status: "rejected" } },
        ]
      : [
          { key: "all", params: {} },
          { key: "pending", params: { approval_status: "pending" } },
          { key: "paid", params: { payment_status: "paid" } },
          { key: "not_paid", params: { payment_status: "not_paid" } },
          { key: "rejected", params: { approval_status: "rejected" } },
        ]
  ), [canSeeAll]);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    Object.assign(params, stripFilterParams(filters));
    return params;
  }, [search, filters]);
  const tabCounts = useTabCounts("/api/v1/cash-requests/", tabCountSpecs, sharedCountParams, filtersReady, countsRev);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: formatCashCategoryLabel(c.name) || c.name })),
    [categories],
  );

  const payable = items.filter((r) => r.can_pay);
  const selectedRows = items.filter((r) => selected.has(r.id));
  const selectionCurrency = selectedRows[0]?.currency;
  const canBulkPay = selectedRows.length > 0 && selectedRows.every((r) => r.can_pay);
  const activeFilterCount = countActiveFilters(filters);
  const approvalDisabled = tab === "pending" || tab === "rejected";
  const paymentDisabled = tab === "paid" || tab === "not_paid";

  function setFilter(name: string, value: string, label?: string) {
    setFilters((s) => {
      const next = { ...s, [name]: value };
      if (label !== undefined) next[`${name}__label`] = label;
      if (!value) delete next[`${name}__label`];
      return next;
    });
  }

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

  const tabs: { key: ListTab; label: string; count?: number }[] = canSeeAll
    ? [
        { key: "all", label: "All requests", count: tabCounts.all ?? 0 },
        { key: "my", label: "My requests", count: tabCounts.my ?? 0 },
        { key: "pending", label: "Pending", count: tabCounts.pending ?? 0 },
        { key: "paid", label: "Paid", count: tabCounts.paid ?? 0 },
        { key: "rejected", label: "Rejected", count: tabCounts.rejected ?? 0 },
      ]
    : [
        { key: "all", label: "All", count: tabCounts.all ?? 0 },
        { key: "pending", label: "Pending", count: tabCounts.pending ?? 0 },
        { key: "paid", label: "Paid", count: tabCounts.paid ?? 0 },
        { key: "not_paid", label: "Not paid", count: tabCounts.not_paid ?? 0 },
        { key: "rejected", label: "Rejected", count: tabCounts.rejected ?? 0 },
      ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconCash /></span> Cash requests</h1>
          <p className="text-sm text-ink-500">Manage and track cash requests across your workspace.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/cash/create"><Button>+ New request</Button></Link>
        </div>
      </div>

      {canSeeAll && <div className="mb-6"><BranchBalancesCard /></div>}

      <Card className="overflow-visible">
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search requests, names, categories…"
        activeFilterCount={activeFilterCount}
        onClear={clearFilters}
        defaultOpen={activeFilterCount > 0}
        trailing={selected.size > 0 ? (
          <div className="flex items-center gap-3 rounded-xl bg-brand-50 px-4 py-2">
            <span className="text-sm font-semibold text-brand-700">{selected.size} selected</span>
            <button onClick={() => setSelected(new Set())} className="text-xs font-medium text-brand-600 hover:text-brand-700">Clear</button>
            {canBulkPay && <Button className="!py-1.5" onClick={() => setBulkPayOpen(true)}>Pay selected</Button>}
          </div>
        ) : null}
        tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
      >
        <SearchableSelect
          label="Clearance number"
          placeholder="Type a file number…"
          value={filters.clearance_file ?? ""}
          onChange={(v, opt) => setFilter("clearance_file", v, opt?.label)}
          endpoint="/api/v1/clearance-files/"
          minSearchLength={1}
          emptyHint="Type a file number, BL, or client name to search…"
          mapItem={(f: { id: string; file_number: string }) => ({ value: f.id, label: f.file_number })}
          initialOption={filters.clearance_file ? { value: filters.clearance_file, label: filters.clearance_file__label || "Selected file" } : null}
        />
        <SearchableSelect
          label="Transportation"
          placeholder="Type a trip reference…"
          value={filters.trip ?? ""}
          onChange={(v, opt) => setFilter("trip", v, opt?.label)}
          endpoint="/api/v1/trips/"
          minSearchLength={1}
          emptyHint="Type a trip reference, origin, or destination to search…"
          mapItem={(t: { id: string; reference: string }) => ({ value: t.id, label: t.reference })}
          initialOption={filters.trip ? { value: filters.trip, label: filters.trip__label || "Selected trip" } : null}
        />
        <SearchableSelect
          label="Cash category"
          placeholder="All categories"
          value={filters.category ?? ""}
          onChange={(v, opt) => setFilter("category", v, opt?.label)}
          options={categoryOptions}
          initialOption={filters.category ? { value: filters.category, label: filters.category__label || "Selected category" } : null}
        />
        <SearchableSelect
          label="User created"
          placeholder="Type a name…"
          value={filters.requested_by ?? ""}
          onChange={(v, opt) => setFilter("requested_by", v, opt?.label)}
          endpoint="/api/v1/auth/team/"
          minSearchLength={1}
          emptyHint="Type a name to search…"
          params={{ status: "active" }}
          mapItem={(m: { user_id: string; display_name: string }) => ({ value: m.user_id, label: m.display_name })}
          initialOption={filters.requested_by ? { value: filters.requested_by, label: filters.requested_by__label || "Selected user" } : null}
        />
        <FilterField label="Approval status">
          <select value={filters.approval_status ?? ""} disabled={approvalDisabled} onChange={(e) => setFilter("approval_status", e.target.value)} className={filterFieldClass}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </FilterField>
        <FilterField label="Payment status">
          <select value={filters.payment_status ?? ""} disabled={paymentDisabled} onChange={(e) => setFilter("payment_status", e.target.value)} className={filterFieldClass}>
            <option value="">All</option>
            <option value="not_paid">Not paid</option>
            <option value="partially_paid">Partially paid</option>
            <option value="paid">Paid</option>
          </select>
        </FilterField>
        <FilterField label="Payment method">
          <select value={filters.preferred_payment_method ?? ""} onChange={(e) => setFilter("preferred_payment_method", e.target.value)} className={filterFieldClass}>
            <option value="">All</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
            <option value="cheque">Cheque</option>
            <option value="mobile">Mobile</option>
          </select>
        </FilterField>
        <FilterField label="Currency">
          <select value={filters.currency ?? ""} onChange={(e) => setFilter("currency", e.target.value)} className={filterFieldClass}>
            <option value="">All</option>
            <option value="TZS">TZS</option>
            <option value="USD">USD</option>
            <option value="ZMW">ZMW</option>
          </select>
        </FilterField>
        {canSeeAll ? (
          <BranchPicker
            label="Payment branch"
            emptyLabel="All branches"
            value={filters.branch || null}
            onChange={(id) => setFilter("branch", id)}
            onlyAccessible={false}
          />
        ) : null}
        <FilterDateRange
          label="Date created"
          after={filters.created_date_after ?? ""}
          before={filters.created_date_before ?? ""}
          onAfter={(v) => setFilter("created_date_after", v)}
          onBefore={(v) => setFilter("created_date_before", v)}
        />
        <FilterDateRange
          label="Date paid"
          after={filters.paid_date_after ?? ""}
          before={filters.paid_date_before ?? ""}
          onAfter={(v) => setFilter("paid_date_after", v)}
          onBefore={(v) => setFilter("paid_date_before", v)}
        />
      </ListFilterBar>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="w-10 px-4 py-3">
                  <Checkbox checked={payable.length > 0 && payable.every((r) => selected.has(r.id))} onChange={toggleAll} />
                </th>
                <th className="whitespace-nowrap px-4 py-3">Category</th>
                <th className="whitespace-nowrap px-4 py-3">Approval status</th>
                <th className="whitespace-nowrap px-4 py-3">Payment status</th>
                <th className="whitespace-nowrap px-4 py-3">Amount</th>
                <th className="whitespace-nowrap px-4 py-3">Requested by</th>
                <th className="whitespace-nowrap px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={7} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">No cash requests match.</td></tr>
              )}
              {!loading && items.map((r) => {
                const eligible = Boolean(r.can_pay) && (!selectionCurrency || r.currency === selectionCurrency);
                const formattedCategory = formatCashCategoryLabel(r.category_name) || r.request_number;
                const categoryLabel = truncateCashCategoryForTable(formattedCategory, 12);
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      {r.can_pay && (
                        <Checkbox checked={selected.has(r.id)} onChange={() => toggleRow(r)} disabled={!eligible} />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex max-w-[12ch] items-center gap-1.5">
                        <Link
                          href={`/cash/${r.id}`}
                          className="truncate text-sm font-semibold text-brand-600 hover:text-brand-700"
                          title={formattedCategory}
                        >
                          {categoryLabel}
                        </Link>
                        {r.is_iou_request && (
                          <span className="shrink-0 rounded bg-warning-100 px-1.5 py-0.5 text-[10px] font-semibold text-warning-700" title="IOU request">IOU</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge value={r.approval_status} />
                        {r.approval_status === "pending" && r.urgency === "urgent" && (
                          <span className="rounded bg-error-100 px-1.5 py-0.5 text-[10px] font-semibold text-error-700">Urgent</span>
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
                    <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-ink-800">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <BulkPayModal open={bulkPayOpen} onClose={() => setBulkPayOpen(false)} requests={selectedRows} onDone={() => { reload(); setSelected(new Set()); }} />
    </div>
  );
}

function Checkbox({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onChange} disabled={disabled}
      className={`flex h-4 w-4 items-center justify-center rounded border-[1.5px] transition disabled:cursor-not-allowed disabled:opacity-30 ${
        checked ? "border-brand-600 bg-deep-600" : "border-ink-300 bg-white hover:border-brand-400"}`}>
      {checked && <IconCheck className="h-3 w-3 text-white" />}
    </button>
  );
}
