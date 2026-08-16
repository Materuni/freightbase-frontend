"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, RowActionButton } from "@/components/primitives";
import { IconBuilding, IconSearch, IconFilter } from "@/components/icons";
import { BranchBalancesCard } from "@/components/branches/BranchBalancesCard";
import { EditBranchModal } from "@/components/branches/EditBranchModal";
import { countryLabel, formatBranchMoney, type Branch } from "@/components/branches/types";

const money = (v: string) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function BranchesPage() {
  const searchParams = useSearchParams();
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const canCreate = usePermissions((s) => s.isOwnerOrHOD);

  const [items, setItems] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [statusTab, setStatusTab] = useState("");
  const [editBranch, setEditBranch] = useState<Branch | null | undefined>(undefined);

  const load = () => {
    setLoading(true);
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    api.get(ep)
      .then((r) => setItems(r.data.results ?? r.data))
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconBuilding className="h-5 w-5" /></span> Branches
          </h1>
          <p className="text-sm text-ink-500">Offices holding cash across your workspace</p>
        </div>
        {canCreate && <Button onClick={() => setEditBranch(null)}>+ New branch</Button>}
      </div>

      <div className="mb-6"><BranchBalancesCard /></div>

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { key: "", label: "All", count: statusCounts.all },
          { key: "active", label: "Active", count: statusCounts.active },
          { key: "inactive", label: "Inactive", count: statusCounts.inactive },
        ].map((t) => (
          <button key={t.key || "all"} onClick={() => setStatusTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              statusTab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name or code…"
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10" />
        </div>
        {(searchInput || statusTab) && (
          <button onClick={() => { setSearchInput(""); setStatusTab(""); }}
            className="flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-ink-500 hover:bg-ink-100">
            <IconFilter className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <Card className="overflow-hidden">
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
              {filtered.map((b) => (
                <tr key={b.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5">
                    <Link href={`/branches/${b.id}`} className="font-semibold text-brand-600 hover:underline">{b.name}</Link>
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
