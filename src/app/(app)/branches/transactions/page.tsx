"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DEFAULT_PAGE_SIZE, paginateLocal } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { usePermissions } from "@/lib/permissions";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { isPendingApproval, type Branch, type BranchTransaction } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, ListTabRibbon, countActiveFilters, FilterField } from "@/components/ListFiltersCollapse";
import { Select } from "@/components/primitives";
import { ListCardHeader } from "@/components/ListCardHeader";

type TabKey = "all" | "pending" | "deposits" | "transfers";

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

  const branchNames = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, b.name])), [branches]);

  const filtered = useMemo(() => {
    let rows = txns;
    if (branchId) rows = rows.filter((t) => t.branch === branchId);
    if (tab === "pending") rows = rows.filter(isPendingApproval);
    if (tab === "deposits") rows = rows.filter((t) => t.transaction_type === "deposit");
    if (tab === "transfers") rows = rows.filter((t) => t.transaction_type === "transfer_out");
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((t) =>
        t.transaction_type.includes(q) ||
        t.currency.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (branchNames[t.branch] ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [txns, tab, branchId, search, branchNames]);

  useEffect(() => { setPage(1); }, [tab, branchId, search]);
  const paged = paginateLocal(filtered, page, pageSize);

  const counts = useMemo(() => ({
    all: txns.length,
    pending: txns.filter(isPendingApproval).length,
    deposits: txns.filter((t) => t.transaction_type === "deposit").length,
    transfers: txns.filter((t) => t.transaction_type === "transfer_out").length,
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
            subtitle="Deposits, transfers, and expenses across all branches."
            icon={<IconBuilding className="h-5 w-5" />}
          />
          <ListFilterBar
            embedded
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search…"
            activeFilterCount={countActiveFilters(filters)}
            onClear={clearFilters}
            defaultOpen={countActiveFilters(filters) > 0}
            tabs={
              <ListTabRibbon
                items={[
                  { key: "all", label: "All", count: counts.all },
                  { key: "pending", label: "Pending approvals", count: counts.pending },
                  { key: "deposits", label: "Deposits", count: counts.deposits },
                  { key: "transfers", label: "Transfers", count: counts.transfers },
                ]}
                value={tab}
                onChange={(k) => setTab(k as TabKey)}
              />
            }
          >
            <FilterField label="Branch">
              <Select value={branchId} onChange={(e) => setFilters((s) => ({ ...s, branch: e.target.value }))}>
                <option value="">All</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </FilterField>
          </ListFilterBar>
          </>
        }
        items={paged.pageItems}
        loading={loading}
        showBranchColumn
        branchNames={branchNames}
        onRefresh={load}
        emptyMessage="No transactions match your filters."
        footer={
          <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
        }
      />
    </div>
  );
}
