"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DEFAULT_PAGE_SIZE, paginateLocal } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { usePermissions } from "@/lib/permissions";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { formatBranchMoney, isPendingApproval, transactionMeta, type Branch, type BranchTransaction } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, ListTabRibbon, countActiveFilters, FilterField } from "@/components/ListFiltersCollapse";
import { Select } from "@/components/primitives";
import { ListCardHeader } from "@/components/ListCardHeader";

type TabKey = "all" | "pending" | "deposits" | "transfers" | "expenses";

export default function BranchTransactionsPage() {
  const searchParams = useSearchParams();
  const branchFromUrl = searchParams.get("branch") ?? "";
  const [txns, setTxns] = useState<BranchTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters } = usePersistedFilters("shehena.branch-txns.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const branchId = filters.branch || branchFromUrl;

  const load = () => {
    setLoading(true);
    fetchAllListItems<BranchTransaction>("/api/v1/branch-transactions/")
      .then(setTxns)
      .catch(() => setTxns([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    fetchAllListItems<Branch>(ep).then(setBranches).catch(() => {});
  }, [canViewAll]);

  useEffect(() => {
    if (branchFromUrl) setFilters((s) => ({ ...s, branch: branchFromUrl }));
  }, [branchFromUrl, setFilters]);

  const filtered = useMemo(() => {
    let rows = txns;
    if (branchId) rows = rows.filter((t) => t.branch === branchId);
    if (tab === "pending") rows = rows.filter(isPendingApproval);
    if (tab === "deposits") rows = rows.filter((t) => t.transaction_type === "deposit");
    if (tab === "transfers") rows = rows.filter((t) => t.transaction_type === "transfer_out" || t.transaction_type === "transfer_in");
    if (tab === "expenses") rows = rows.filter((t) => t.transaction_type === "expense" || t.transaction_type === "external_payment");
    if (filters.currency) rows = rows.filter((t) => t.currency === filters.currency);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((t) =>
        transactionMeta(t.transaction_type).label.toLowerCase().includes(q) ||
        t.currency.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.branch_name ?? "").toLowerCase().includes(q) ||
        (t.destination_branch_name ?? "").toLowerCase().includes(q) ||
        (t.created_by_name ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [txns, tab, branchId, search, filters.currency]);

  // Money in, out and net per currency for the rows in view — approved ones
  // only, since a pending or rejected request has not moved any balance.
  const totals = useMemo(() => {
    const byCurrency: Record<string, { in: number; out: number }> = {};
    for (const t of filtered) {
      if (t.status !== "Active") continue;
      const { direction } = transactionMeta(t.transaction_type);
      if (direction === "none") continue;
      const row = (byCurrency[t.currency] ??= { in: 0, out: 0 });
      row[direction] += Number(t.amount || 0);
    }
    return Object.entries(byCurrency).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const scopeLabel = [
    branchId ? (branches.find((b) => b.id === branchId)?.name ?? "One branch") : "All branches",
    { all: "", pending: "pending", deposits: "deposits", transfers: "transfers", expenses: "payments out" }[tab],
    filters.currency ?? "",
  ].filter(Boolean).join(" · ");

  useEffect(() => { setPage(1); }, [tab, branchId, search, filters.currency]);
  const paged = paginateLocal(filtered, page, pageSize);

  const counts = useMemo(() => ({
    all: txns.length,
    pending: txns.filter(isPendingApproval).length,
    deposits: txns.filter((t) => t.transaction_type === "deposit").length,
    transfers: txns.filter((t) => t.transaction_type === "transfer_out" || t.transaction_type === "transfer_in").length,
    expenses: txns.filter((t) => t.transaction_type === "expense" || t.transaction_type === "external_payment").length,
  }), [txns]);

  return (
    <div>
      <Link href="/branches" className="mb-3 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>

      <div className="mb-6"><BranchBalancesCard /></div>

      <BranchTransactionTable
        toolbar={
          <>
          <ListCardHeader
            title="Branch transactions"
            subtitle="Deposits, transfers and payments across all branches."
            icon={<IconBuilding className="h-5 w-5" />}
          />
          <ListFilterBar
            embedded
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search type, branch, person or description…"
            activeFilterCount={countActiveFilters(filters)}
            onClear={clearFilters}
            defaultOpen={countActiveFilters(filters) > 0}
          >
            <FilterField label="Branch">
              <Select value={branchId} onChange={(e) => setFilters((s) => ({ ...s, branch: e.target.value }))}>
                <option value="">All</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </FilterField>
            <FilterField label="Currency">
              <Select value={filters.currency ?? ""} onChange={(e) => setFilters((s) => ({ ...s, currency: e.target.value }))}>
                <option value="">All</option>
                <option value="TZS">TZS</option>
                <option value="USD">USD</option>
                <option value="ZMW">ZMW</option>
              </Select>
            </FilterField>
          </ListFilterBar>
          {/* What moved for the rows in view, above the tabs as on Thosmamis:
              approved money in minus out, per currency, red when more went out. */}
          {totals.length > 0 && (
            <div className="px-5 pt-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ink-200 px-4 py-2.5 text-sm">
                <span className="text-xs text-ink-500" title="Approved money in minus money out, for the branch, tab and filters shown. This is movement, not a balance.">
                  <span className="font-medium">Net in − out</span>
                  <span className="text-ink-400"> ({scopeLabel})</span>
                </span>
                {totals.map(([currency, t]) => {
                  const net = t.in - t.out;
                  return (
                    <span key={currency} className="tabular-nums" title={`In ${formatBranchMoney(t.in, currency)} · Out ${formatBranchMoney(t.out, currency)}`}>
                      <span className="text-xs text-ink-500">{currency}</span>{" "}
                      <span className={`font-semibold ${net < 0 ? "text-error-600" : "text-ink-900"}`}>
                        {net > 0 ? "+" : net < 0 ? "−" : ""}{formatBranchMoney(Math.abs(net), currency).replace(`${currency} `, "")}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
          <ListTabRibbon
            items={[
              { key: "all", label: "All", count: counts.all },
              { key: "pending", label: "Pending approvals", count: counts.pending },
              { key: "deposits", label: "Deposits", count: counts.deposits },
              { key: "transfers", label: "Transfers", count: counts.transfers },
              { key: "expenses", label: "Payments out", count: counts.expenses },
            ]}
            value={tab}
            onChange={(k) => setTab(k as TabKey)}
          />
          </>
        }
        items={paged.pageItems}
        loading={loading}
        showBranchColumn
        onRefresh={load}
        emptyMessage="No transactions match your filters."
        footer={
          <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
        }
      />
    </div>
  );
}
