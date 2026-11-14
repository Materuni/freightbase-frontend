"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, RowActionButton } from "@/components/primitives";
import { IconBuilding } from "@/components/icons";
import { ListFilterBar, ListTabRibbon } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { EditBranchModal } from "@/components/branches/EditBranchModal";
import { countryLabel, formatBranchMoney, type Branch } from "@/components/branches/types";
import { DEFAULT_PAGE_SIZE, paginateLocal } from "@/lib/useList";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

const money = (v: string) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function BranchesPage() {
  const searchParams = useSearchParams();
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const canCreate = usePermissions((s) => s.isOwnerOrHOD);

  const [items, setItems] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [statusTab, setStatusTab] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [editBranch, setEditBranch] = useState<Branch | null | undefined>(undefined);

  const load = () => {
    setLoading(true);
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    fetchAllListItems<Branch>(ep)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [canViewAll]);

  useEffect(() => {
    if (canCreate && searchParams.get("action") === "create") setEditBranch(null);
  }, [canCreate, searchParams]);

  const filtered = useMemo(() => {
    let rows = items;
    if (statusTab) rows = rows.filter((b) => b.status === statusTab);
    if (searchInput.trim()) {
      const q = searchInput.trim().toLowerCase();
      rows = rows.filter((b) =>
        b.name.toLowerCase().includes(q) || b.branch_code.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [items, statusTab, searchInput]);

  useEffect(() => { setPage(1); }, [statusTab, searchInput]);
  const paged = paginateLocal(filtered, page, pageSize);

  const statusCounts = useMemo(() => ({
    all: items.length,
    active: items.filter((b) => b.status === "active").length,
    inactive: items.filter((b) => b.status !== "active").length,
  }), [items]);

  async function deleteBranch(b: Branch) {
    if (!window.confirm(`Delete branch "${b.name}"? This cannot be undone.`)) return;
    await api.delete(`/api/v1/branches/${b.id}/`).catch(() => {});
    load();
  }

  return (
    <div>
      <div className="mb-6"><BranchBalancesCard /></div>

      <Card className="overflow-hidden">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>
              <span className="text-brand-500"><IconBuilding className="h-5 w-5" /></span> Branches
            </h1>
            <p className={LIST_CARD_SUBTITLE}>Offices holding cash across your workspace</p>
          </div>
          {canCreate && <Button onClick={() => setEditBranch(null)}>+ New branch</Button>}
        </div>
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search name or code…"
        tabs={
          <ListTabRibbon
            items={[
              { key: "all", label: "All", count: statusCounts.all },
              { key: "active", label: "Active", count: statusCounts.active },
              { key: "inactive", label: "Inactive", count: statusCounts.inactive },
            ]}
            value={statusTab || "all"}
            onChange={(k) => setStatusTab(k === "all" ? "" : k)}
          />
        }
      />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Branch</th>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Country</th>
                <th className="px-5 py-3">TZS</th>
                <th className="px-5 py-3">USD</th>
                <th className="px-5 py-3">ZMW</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-10 text-center text-ink-400">No branches match.</td></tr>
              )}
              {paged.pageItems.map((b) => (
                <tr key={b.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5">
                    <Link href={`/branches/${b.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{b.name}</Link>
                  </td>
                  <td className="px-5 py-3.5 text-ink-700">{b.branch_code}</td>
                  <td className="px-5 py-3.5 text-ink-700">{countryLabel(b.country)}</td>
                  <td className="px-5 py-3.5 font-medium">{money(b.balance_tzs)}</td>
                  <td className="px-5 py-3.5 font-medium">{money(b.balance_usd)}</td>
                  <td className="px-5 py-3.5 font-medium">{money(b.balance_kwacha)}</td>
                  <td className="px-5 py-3.5"><Badge value={b.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    {canCreate && (
                      <div className="flex justify-end gap-2">
                        <RowActionButton tone="ink" onClick={() => setEditBranch(b)}>Edit</RowActionButton>
                        <RowActionButton tone="error" onClick={() => deleteBranch(b)}>Delete</RowActionButton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <EditBranchModal
        open={editBranch !== undefined}
        onClose={() => setEditBranch(undefined)}
        branch={editBranch === null ? null : editBranch ?? null}
        onDone={load}
      />
    </div>
  );
}
