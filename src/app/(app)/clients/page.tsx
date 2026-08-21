"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, TableSkeletonRows } from "@/components/primitives";
import { ActionsMenu } from "@/components/DetailActions";
import { ListFilterBar, countActiveFilters, filterFieldClass } from "@/components/ListFiltersCollapse";
import { EditClientModal } from "@/components/clients/EditClientModal";
import type { Client } from "@/components/clients/types";
import { IconUsers } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";

type ListTab = "all" | "active" | "inactive" | "clearance" | "transport";

export default function Clients() {
  const router = useRouter();
  const [items, setItems] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editClient, setEditClient] = useState<Client | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (tab === "active") params.set("status", "active");
    if (tab === "inactive") params.set("status", "suspended");
    if (tab === "clearance") params.set("service_tab", "clearance");
    if (tab === "transport") params.set("service_tab", "transport");
    if (serviceFilter) params.set("service_type", serviceFilter);
    if (statusFilter) params.set("status", statusFilter);
    const qs = params.toString();
    return qs ? `/api/v1/clients/?${qs}` : "/api/v1/clients/";
  }, [search, tab, serviceFilter, statusFilter]);

  const load = () => {
    setLoading(true);
    api.get(listEndpoint)
      .then((r) => setItems(r.data.results ?? r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [listEndpoint]);

  const counts = useMemo(() => ({
    all: items.length,
    active: items.filter((c) => c.status === "active").length,
    inactive: items.filter((c) => c.status === "suspended").length,
    clearance: items.filter((c) => c.service_type === "clearance" || c.service_type === "both").length,
    transport: items.filter((c) => c.service_type === "transport" || c.service_type === "both").length,
  }), [items]);

  const tabs: { key: ListTab; label: string; count: number }[] = [
    { key: "all", label: "All clients", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "inactive", label: "Inactive", count: counts.inactive },
    { key: "clearance", label: "Clearance", count: counts.clearance },
    { key: "transport", label: "Transport", count: counts.transport },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconUsers /></span>
            Clients
          </h1>
          <p className="text-sm text-ink-500">Manage clients for clearance and transportation services</p>
        </div>
        <Link href="/clients/create"><Button>+ New client</Button></Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <ListFilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by name, email, phone, TIN…"
        activeFilterCount={countActiveFilters({ serviceFilter, statusFilter })}
        onClear={() => { setServiceFilter(""); setStatusFilter(""); }}
      >
        <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Service: All</option>
          <option value="clearance">Clearance</option>
          <option value="transport">Transport</option>
          <option value="both">Both</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Status: All</option>
          <option value="active">Active</option>
          <option value="suspended">Inactive</option>
        </select>
      </ListFilterBar>

      <Card className="overflow-visible">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-4 py-3">Client</th>
                <th className="whitespace-nowrap px-4 py-3">Phone</th>
                <th className="whitespace-nowrap px-4 py-3">Email</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={5} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-400">No clients found</td></tr>
              )}
              {!loading && items.map((c) => (
                <tr key={c.id} className="border-b border-ink-100 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/clients/${c.id}`} className="font-semibold text-brand-600 hover:text-brand-700">
                      {formatClientName(c.name) || c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-600">{c.phone || "—"}</td>
                  <td className="px-4 py-3 text-ink-600">{c.email || "—"}</td>
                  <td className="px-4 py-3"><Badge value={c.status === "suspended" ? "inactive" : c.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <ActionsMenu
                        label="Actions"
                        triggerClassName="!px-3 !py-1.5 text-xs"
                        items={[
                          { id: "view", label: "View details", onClick: () => router.push(`/clients/${c.id}`) },
                          { id: "edit", label: "Edit", onClick: () => setEditClient(c) },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <EditClientModal
        open={!!editClient}
        client={editClient}
        onClose={() => setEditClient(null)}
        onDone={(updated) => {
          setItems((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
          setEditClient(null);
        }}
      />
    </div>
  );
}
