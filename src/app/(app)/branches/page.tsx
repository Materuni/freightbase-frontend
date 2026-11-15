"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { ActionsMenu } from "@/components/DetailActions";
import { IconBuilding } from "@/components/icons";
import { ListFilterBar, ListTabRibbon } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { EditBranchModal } from "@/components/branches/EditBranchModal";
import { countryLabel, formatBranchMoney, type Branch } from "@/components/branches/types";
import { DEFAULT_PAGE_SIZE, paginateLocal } from "@/lib/useList";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

/** A balance without the currency code (the column says which), red if negative. */
function Balance({ value, currency }: { value: string; currency: string }) {
  const n = Number(value ?? 0);
  return (
    <span className={`whitespace-nowrap font-semibold tabular-nums ${n < 0 ? "text-error-600" : n === 0 ? "text-ink-400" : "text-ink-900"}`}>
      {formatBranchMoney(n, currency).replace(`${currency} `, "")}
    </span>
  );
}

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
  const [deleting, setDeleting] = useState<Branch | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const router = useRouter();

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

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api.delete(`/api/v1/branches/${deleting.id}/`);
      setDeleting(null);
      load();
    } catch {
      setDeleteError("Couldn't delete the branch. Try again.");
    } finally {
      setDeleteBusy(false);
    }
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
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3 text-right">TZS</th>
                <th className="px-4 py-3 text-right">USD</th>
                <th className="px-4 py-3 text-right">ZMW</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-400">No branches match.</td></tr>
              )}
              {paged.pageItems.map((b) => (
                <tr key={b.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  {/* Name with the code beneath, like the numbered lists. */}
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600" aria-hidden>
                        <IconBuilding className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 max-w-[240px]">
                        <Link href={`/branches/${b.id}`} className="block truncate text-sm font-semibold text-ink-900 hover:text-brand-600" title={b.name}>{b.name}</Link>
                        <span className="block truncate text-xs text-ink-500">
                          {b.branch_code}{b.is_head_office ? " · Head office" : ""}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-600">{countryLabel(b.country)}</td>
                  <td className="px-4 py-3 text-right"><Balance value={b.balance_tzs} currency="TZS" /></td>
                  <td className="px-4 py-3 text-right"><Balance value={b.balance_usd} currency="USD" /></td>
                  <td className="px-4 py-3 text-right"><Balance value={b.balance_kwacha} currency="ZMW" /></td>
                  <td className={`whitespace-nowrap px-4 py-3 ${b.status === "active" ? "text-ink-600" : "text-error-600"}`}>
                    {b.status === "active" ? "Active" : "Inactive"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end">
                      <ActionsMenu
                        size="sm"
                        items={[
                          { id: "view", label: "View details", icon: <IconBuilding />, onClick: () => router.push(`/branches/${b.id}`) },
                          ...(canCreate ? [
                            { id: "edit", label: "Edit branch", onClick: () => setEditBranch(b) },
                            { id: "delete", label: "Delete branch", destructive: true, onClick: () => { setDeleteError(null); setDeleting(b); } },
                          ] : []),
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} tone="danger" title="Delete branch" subtitle={deleting ? `${deleting.name} · ${deleting.branch_code}` : undefined}>
        <ModalQuestion tone="danger">Delete this branch? This cannot be undone.</ModalQuestion>
        {deleteError && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{deleteError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDeleting(null)}>Keep branch</Button>
          <Button variant="danger" loading={deleteBusy} loadingLabel="Deleting…" onClick={confirmDelete}>Delete branch</Button>
        </ModalActions>
      </Modal>

      <EditBranchModal
        open={editBranch !== undefined}
        onClose={() => setEditBranch(undefined)}
        branch={editBranch === null ? null : editBranch ?? null}
        onDone={load}
      />
    </div>
  );
}
