"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { DEFAULT_PAGE_SIZE, usePagedList } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Badge, Button, Card, Checkbox, RowActionButton, Select, TableSkeletonRows } from "@/components/primitives";
import { ListFilterBar, ListTabRibbon, countActiveFilters } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { PaySalaryModal } from "@/components/finance/PaySalaryModal";
import { currentPeriod, errText, money, MONTHS } from "@/components/finance/formatters";
import type { Salary } from "@/components/finance/types";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

type ListTab = "all" | "my" | "unpaid" | "pending";

export default function SalariesPage() {
  const canSeeAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const canExportTxt = usePermissions((s) => s.isFinance);
  const period = currentPeriod();
  const [tab, setTab] = useState<ListTab>(canSeeAll ? "all" : "my");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, ready: filtersReady } = usePersistedFilters("shehena.salaries.filters.v1");
  const month = filters.month || period.month;
  const year = filters.year || period.year;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [payTarget, setPayTarget] = useState<Salary | null>(null);
  const [bulkPay, setBulkPay] = useState(false);
  const [approveIds, setApproveIds] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    if (year) params.set("year", year);
    if (tab === "pending") params.set("approval_status", "pending");
    if (tab === "unpaid") params.set("payment_status", "not_paid");
    const qs = params.toString();
    return qs ? `/api/v1/salaries/?${qs}` : "/api/v1/salaries/";
  }, [month, year, tab]);

  const fetchUrl = tab === "my" ? "/api/v1/salaries/mine/" : listEndpoint;
  useEffect(() => { setPage(1); }, [fetchUrl]);
  const { items, count, loading, reload } = usePagedList<Salary>(fetchUrl, page, pageSize, filtersReady);
  const load = reload;
  useEffect(() => { setSelected(new Set()); }, [fetchUrl, page]);

  const tabCountSpecs = useMemo((): TabCountSpec[] => (
    canSeeAll
      ? [
          { key: "all", params: {} },
          { key: "my", path: "/api/v1/salaries/mine/" },
          { key: "unpaid", params: { payment_status: "not_paid" } },
          { key: "pending", params: { approval_status: "pending" } },
        ]
      : [{ key: "my", path: "/api/v1/salaries/mine/" }]
  ), [canSeeAll]);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (month) params.month = month;
    if (year) params.year = year;
    return params;
  }, [month, year]);
  const tabCounts = useTabCounts("/api/v1/salaries/", tabCountSpecs, sharedCountParams, filtersReady);

  const displayed = useMemo(() => {
    if (!search) return items;
    const q = search.toLowerCase();
    return items.filter((r) => (r.employee_name || "").toLowerCase().includes(q));
  }, [items, search]);

  const payable = displayed.filter((r) => r.can_pay);
  const approvable = displayed.filter((r) => r.can_approve);
  const selectedRows = displayed.filter((r) => selected.has(r.id));

  async function bulkApprove() {
    if (!approveIds?.length) return;
    setBusy(true); setError(null);
    try {
      await api.post("/api/v1/salaries/bulk-approve/", { salary_ids: approveIds });
      setApproveIds(null);
      load();
    } catch (e) { setError(errText(e, "Bulk approve failed.")); }
    finally { setBusy(false); }
  }

  async function exportTxt() {
    const ids = selectedRows.filter((r) => r.payment_status === "not_paid").map((r) => r.id);
    if (!ids.length) { setError("Select unpaid salaries to export."); return; }
    setBusy(true); setError(null);
    try {
      const r = await api.post("/api/v1/salaries/bulk-export-txt/", { salary_ids: ids }, { responseType: "blob" });
      if (r.data?.type && String(r.data.type).includes("json")) {
        const text = await r.data.text();
        const parsed = JSON.parse(text);
        setError(parsed.detail || "Export failed.");
        return;
      }
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `salaries_bulk_${year}_${String(month).padStart(2, "0")}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(errText(e, "TXT export failed.")); }
    finally { setBusy(false); }
  }

  const tabs: { key: ListTab; label: string; count?: number }[] = canSeeAll
    ? [
        { key: "all", label: "All", count: tabCounts.all ?? 0 },
        { key: "my", label: "My", count: tabCounts.my ?? 0 },
        { key: "unpaid", label: "Unpaid", count: tabCounts.unpaid ?? 0 },
        { key: "pending", label: "Pending", count: tabCounts.pending ?? 0 },
      ]
    : [{ key: "my", label: "My salaries", count: tabCounts.my ?? 0 }];

  const years = Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() - 2 + i));

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}

      <Card className="overflow-x-auto p-0">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>Salaries</h1>
            <p className={LIST_CARD_SUBTITLE}>Approve, pay, and export the monthly payroll run.</p>
          </div>
          {canSeeAll && (
            <Link href="/finance/projected-eom" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Projected end of month →
            </Link>
          )}
        </div>
      <ListFilterBar searchValue={searchInput} onSearchChange={setSearchInput} searchPlaceholder="Search employee…"
        embedded
        activeFilterCount={countActiveFilters({ month: month !== period.month ? month : "", year: year !== period.year ? year : "" })}
        onClear={() => setFilters({ month: period.month, year: period.year })}
        trailing={canSeeAll && selectedRows.length > 0 ? (
          <div className="flex gap-2">
            {approvable.some((r) => selected.has(r.id)) && (
              <Button type="button" variant="subtle" onClick={() => setApproveIds(selectedRows.filter((r) => r.can_approve).map((r) => r.id))}>Approve selected</Button>
            )}
            {payable.some((r) => selected.has(r.id)) && (
              <Button type="button" onClick={() => { setPayTarget(selectedRows.find((r) => r.can_pay) || null); setBulkPay(true); }}>Pay selected</Button>
            )}
            {canExportTxt && <Button type="button" variant="ghost" onClick={exportTxt} loading={busy}>Generate TXT</Button>}
          </div>
        ) : undefined}
        tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
      >
        <Select label="Month" value={month} onChange={(e) => setFilters((s) => ({ ...s, month: e.target.value }))}>
          {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
        <Select label="Year" value={year} onChange={(e) => setFilters((s) => ({ ...s, year: e.target.value }))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
      </ListFilterBar>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              {canSeeAll && <th className="px-4 py-3"><Checkbox
                aria-label="Select all salaries"
                checked={displayed.length > 0 && displayed.every((r) => selected.has(r.id))}
                indeterminate={selected.size > 0 && !displayed.every((r) => selected.has(r.id))}
                onChange={(e) => setSelected(e.target.checked ? new Set(displayed.map((r) => r.id)) : new Set())}
              /></th>}
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Net</th>
              <th className="px-4 py-3">Approval</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={canSeeAll ? 7 : 6} />}
            {!loading && displayed.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                {canSeeAll && (
                  <td className="px-4 py-3">
                    <Checkbox checked={selected.has(row.id)} aria-label={`Select ${row.employee_name}`} onChange={() => {
                      setSelected((prev) => { const n = new Set(prev); n.has(row.id) ? n.delete(row.id) : n.add(row.id); return n; });
                    }} />
                  </td>
                )}
                <td className="px-4 py-3 font-medium text-ink-900">{row.employee_name}</td>
                <td className="px-4 py-3 text-ink-600">{row.month_display} {row.year}</td>
                <td className="px-4 py-3">{money(row.total_amount, row.currency)}</td>
                <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link href={`/finance/salaries/${row.id}`} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600">View</Link>
                    {row.can_approve && <RowActionButton onClick={() => setApproveIds([row.id])}>Approve</RowActionButton>}
                    {row.can_pay && <RowActionButton onClick={() => { setPayTarget(row); setBulkPay(false); }}>Pay</RowActionButton>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && displayed.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-ink-400">No salaries for this period.</td></tr>
            )}
          </tbody>
        </table>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <PaySalaryModal
        open={!!payTarget}
        onClose={() => { setPayTarget(null); setBulkPay(false); }}
        salary={payTarget}
        bulkIds={bulkPay ? selectedRows.filter((r) => r.can_pay).map((r) => r.id) : undefined}
        onDone={load}
      />
      <ConfirmModal
        open={!!approveIds}
        onClose={() => setApproveIds(null)}
        onConfirm={bulkApprove}
        title="Approve salaries"
        subtitle={`${approveIds?.length || 0} pending ${approveIds?.length === 1 ? "salary" : "salaries"}`}
        confirmLabel="Approve"
        loading={busy}
      />
    </div>
  );
}
