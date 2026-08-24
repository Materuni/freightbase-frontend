"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useList } from "@/lib/useList";
import { usePermissions } from "@/lib/permissions";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { isPendingApproval, type Branch, type BranchTransaction } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";
import { api } from "@/lib/api";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass } from "@/components/ListFiltersCollapse";

type TabKey = "all" | "pending" | "deposits" | "transfers";

export default function BranchTransactionsPage() {
  const searchParams = useSearchParams();
  const branchFilter = searchParams.get("branch") ?? "";
  const { items: txns, loading, reload } = useList<BranchTransaction>("/api/v1/branch-transactions/");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState(branchFilter);
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);

  useEffect(() => {
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    api.get(ep).then((r) => setBranches(r.data.results ?? r.data)).catch(() => {});
  }, [canViewAll]);

  useEffect(() => { setBranchId(branchFilter); }, [branchFilter]);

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

  const counts = useMemo(() => ({
    all: txns.length,
    pending: txns.filter(isPendingApproval).length,
    deposits: txns.filter((t) => t.transaction_type === "deposit").length,
    transfers: txns.filter((t) => t.transaction_type === "transfer_out").length,
  }), [txns]);

  return (
    <div>
      <Link href="/branches" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>
      <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconBuilding className="h-5 w-5" /></span> Branch transactions
      </h1>
      <p className="mb-6 text-sm text-ink-500">Deposits, transfers, and expenses across all branches.</p>

      <div className="mb-6"><BranchBalancesCard /></div>

      <BranchTransactionTable
        toolbar={
          <ListFilterBar
            embedded
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search…"
            activeFilterCount={countActiveFilters({ branchId })}
            onClear={() => setBranchId("")}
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
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={filterFieldClass}>
              <option value="">All branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </ListFilterBar>
        }
        items={filtered}
        loading={loading}
        showBranchColumn
        branchNames={branchNames}
        onRefresh={reload}
        emptyMessage="No transactions match your filters."
      />
    </div>
  );
}
