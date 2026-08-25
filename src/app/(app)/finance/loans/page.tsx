"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, usePagedList } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Button, Card, Badge, Select, RowActionButton, TableSkeletonRows } from "@/components/primitives";
import { ListFilterBar, ListTabRibbon, countActiveFilters, FilterDateRange } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { Modal } from "@/components/Modal";
import { BranchPicker } from "@/components/BranchPicker";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { errText, money } from "@/components/finance/formatters";
import { formatDisplayLabel } from "@/lib/textFormatting";
import type { Loan, PaymentMethod } from "@/components/finance/types";

type ListTab = "all" | "pending" | "ready" | "disbursed";

export default function LoansPage() {
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, ready: filtersReady } = usePersistedFilters("shehena.loans.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [payLoan, setPayLoan] = useState<Loan | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.employee) params.set("employee", filters.employee);
    if (tab === "pending") params.set("final_approval_status", "pending");
    if (tab === "ready") {
      params.set("final_approval_status", "final_approval");
      params.set("payment_status", "not_paid");
    }
    if (tab === "disbursed") params.set("payment_status", "paid");
    const qs = params.toString();
    return qs ? `/api/v1/loans/?${qs}` : "/api/v1/loans/";
  }, [tab, filters.employee]);

  useEffect(() => { setPage(1); }, [listEndpoint]);
  const { items, count, loading, reload } = usePagedList<Loan>(listEndpoint, page, pageSize, filtersReady);

  const tabCountSpecs = useMemo((): TabCountSpec[] => [
    { key: "all", params: {} },
    { key: "pending", params: { final_approval_status: "pending" } },
    { key: "ready", params: { final_approval_status: "final_approval", payment_status: "not_paid" } },
    { key: "disbursed", params: { payment_status: "paid" } },
  ], []);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (filters.employee) params.employee = filters.employee;
    return params;
  }, [filters.employee]);
  const tabCounts = useTabCounts("/api/v1/loans/", tabCountSpecs, sharedCountParams, filtersReady);

  const displayed = useMemo(() => {
    let rows = items;
    if (filters.currency) rows = rows.filter((r) => r.currency === filters.currency);
    if (filters.created_after) {
      const after = new Date(filters.created_after);
      rows = rows.filter((r) => r.created_at && new Date(r.created_at) >= after);
    }
    if (filters.created_before) {
      const before = new Date(filters.created_before);
      before.setHours(23, 59, 59, 999);
      rows = rows.filter((r) => r.created_at && new Date(r.created_at) <= before);
    }
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r) => (r.employee_name || "").toLowerCase().includes(q));
    }
    return rows;
  }, [items, filters.currency, filters.created_after, filters.created_before, search]);

  async function disburse() {
    if (!payLoan || !branch) { setError("Pick a branch."); return; }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${payLoan.id}/pay/`, { branch, payment_method: paymentMethod });
      setPayLoan(null);
      reload();
    } catch (e) { setError(errText(e, "Disbursement failed.")); }
    finally { setBusy(false); }
  }

  const tabs: { key: ListTab; label: string; count?: number }[] = [
    { key: "all", label: "All", count: tabCounts.all ?? 0 },
    { key: "pending", label: "Pending approval", count: tabCounts.pending ?? 0 },
    { key: "ready", label: "Ready to disburse", count: tabCounts.ready ?? 0 },
    { key: "disbursed", label: "Disbursed", count: tabCounts.disbursed ?? 0 },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Staff loans</h1>
        <p className="text-sm text-ink-500">Review, approve, and disburse employee loan requests.</p>
      </div>

      <p className="rounded-lg border border-brand-100 bg-brand-50/50 px-4 py-3 text-sm text-ink-600">
        Loans are requested by staff from{" "}
        <Link href="/account/loans/new" className="font-semibold text-brand-600">My Account → Loans → Request loan</Link>.
        Finance does not create loans on behalf of employees.
      </p>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <Card className="overflow-x-auto p-0">
        <ListFilterBar
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Search employee…"
          embedded
          activeFilterCount={countActiveFilters({
            employee: filters.employee,
            currency: filters.currency,
            created_after: filters.created_after,
            created_before: filters.created_before,
          })}
          onClear={() => setFilters({ employee: "", currency: "", created_after: "", created_before: "" })}
          tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
        >
          <EmployeeSelect
            label="Employee"
            value={filters.employee || ""}
            onChange={(employee) => setFilters((s) => ({ ...s, employee }))}
          />
          <Select label="Currency" value={filters.currency || ""} onChange={(e) => setFilters((s) => ({ ...s, currency: e.target.value }))}>
            <option value="">All</option>
            <option>TZS</option>
            <option>USD</option>
            <option>ZMW</option>
          </Select>
          <FilterDateRange
            label="Created date"
            after={filters.created_after || ""}
            before={filters.created_before || ""}
            onAfter={(created_after) => setFilters((s) => ({ ...s, created_after }))}
            onBefore={(created_before) => setFilters((s) => ({ ...s, created_before }))}
          />
        </ListFilterBar>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Guarantor</th>
              <th className="px-4 py-3">Chain</th>
              <th className="px-4 py-3">Repayment</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <TableSkeletonRows columns={6} />}
            {!loading && displayed.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                <td className="px-4 py-3">{row.guarantor_name || "—"}</td>
                <td className="px-4 py-3 text-xs">
                  G {formatDisplayLabel(row.guarantor_approval_status)} · H {formatDisplayLabel(row.hod_approval_status)} · A {formatDisplayLabel(row.accountant_approval_status)} · M {formatDisplayLabel(row.final_approval_status)}
                </td>
                <td className="px-4 py-3"><Badge value={row.repayment_status} /></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link href={`/finance/loans/${row.id}`} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600">View</Link>
                    {row.can_pay && <RowActionButton onClick={() => setPayLoan(row)}>Disburse</RowActionButton>}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && displayed.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-400">No loans match this view.</td></tr>
            )}
          </tbody>
        </table>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <Modal open={!!payLoan} onClose={() => setPayLoan(null)} title="Disburse loan">
        <p className="mb-3 text-sm text-ink-500">{payLoan?.employee_name} · {payLoan ? money(payLoan.amount, payLoan.currency) : ""}</p>
        <div className="space-y-3">
          <BranchPicker value={branch} onChange={setBranch} label="Paying branch" required />
          <Select label="Payment method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="mobile">Mobile money</option>
            <option value="cheque">Cheque</option>
          </Select>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPayLoan(null)}>Cancel</Button>
          <Button loading={busy} onClick={disburse}>Disburse</Button>
        </div>
      </Modal>
    </div>
  );
}
