"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DEFAULT_PAGE_SIZE, usePagedList } from "@/lib/useList";
import { stripFilterParams, usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Button, Card, Badge, TableSkeletonRows, Select } from "@/components/primitives";
import { ActionsMenu } from "@/components/DetailActions";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass, FilterField } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { EditClientModal } from "@/components/clients/EditClientModal";
import type { Client } from "@/components/clients/types";
import { IconUsers } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

type ListTab = "all" | "active" | "inactive" | "clearance" | "transport";

export default function Clients() {
  const router = useRouter();
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters, ready: filtersReady } = usePersistedFilters("shehena.clients.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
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
    for (const [k, v] of Object.entries(stripFilterParams(filters))) {
      if ((tab === "active" || tab === "inactive") && k === "status") continue;
      params.set(k, v);
    }
    const qs = params.toString();
    return qs ? `/api/v1/clients/?${qs}` : "/api/v1/clients/";
  }, [search, tab, filters]);

  useEffect(() => { setPage(1); }, [listEndpoint]);
  const { items, count, loading, reload } = usePagedList<Client>(listEndpoint, page, pageSize, filtersReady);

  const tabCountSpecs = useMemo((): TabCountSpec[] => [
    { key: "all", params: {} },
    { key: "active", params: { status: "active" } },
    { key: "inactive", params: { status: "suspended" } },
    { key: "clearance", params: { service_tab: "clearance" } },
    { key: "transport", params: { service_tab: "transport" } },
  ], []);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    Object.assign(params, stripFilterParams(filters));
    return params;
  }, [search, filters]);
  const tabCounts = useTabCounts("/api/v1/clients/", tabCountSpecs, sharedCountParams, filtersReady);

  const tabs: { key: ListTab; label: string; count?: number }[] = [
    { key: "all", label: "All clients", count: tabCounts.all ?? 0 },
    { key: "active", label: "Active", count: tabCounts.active ?? 0 },
    { key: "inactive", label: "Inactive", count: tabCounts.inactive ?? 0 },
    { key: "clearance", label: "Clearance", count: tabCounts.clearance ?? 0 },
    { key: "transport", label: "Transport", count: tabCounts.transport ?? 0 },
  ];

  return (
    <div>
      <Card className="overflow-visible">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>
              <span className="text-brand-500"><IconUsers /></span>
              Clients
            </h1>
            <p className={LIST_CARD_SUBTITLE}>Manage clients for clearance and transportation services</p>
          </div>
          <Link href="/clients/create"><Button>+ New client</Button></Link>
        </div>
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by name, email, phone, TIN…"
        activeFilterCount={countActiveFilters(filters)}
        onClear={clearFilters}
        defaultOpen={countActiveFilters(filters) > 0}
        tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
      >
        <FilterField label="Name">
          <input
            value={filters.name ?? ""}
            onChange={(e) => setFilters((s) => ({ ...s, name: e.target.value }))}
            placeholder="Search name…"
            className={filterFieldClass}
          />
        </FilterField>
        <FilterField label="Phone">
          <input
            value={filters.phone ?? ""}
            onChange={(e) => setFilters((s) => ({ ...s, phone: e.target.value }))}
            placeholder="Search phone…"
            className={filterFieldClass}
          />
        </FilterField>
        <FilterField label="Email">
          <input
            value={filters.email ?? ""}
            onChange={(e) => setFilters((s) => ({ ...s, email: e.target.value }))}
            placeholder="Search email…"
            className={filterFieldClass}
          />
        </FilterField>
        <FilterField label="Service">
          <Select value={filters.service_type ?? ""} onChange={(e) => setFilters((s) => ({ ...s, service_type: e.target.value }))}>
            <option value="">All</option>
            <option value="clearance">Clearance</option>
            <option value="transport">Transport</option>
            <option value="both">Both</option>
          </Select>
        </FilterField>
        <FilterField label="Status">
          <Select value={filters.status ?? ""} disabled={tab === "active" || tab === "inactive"} onChange={(e) => setFilters((s) => ({ ...s, status: e.target.value }))}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Inactive</option>
          </Select>
        </FilterField>
      </ListFilterBar>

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
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <EditClientModal
        open={!!editClient}
        client={editClient}
        onClose={() => setEditClient(null)}
        onDone={() => {
          reload();
          setEditClient(null);
        }}
      />
    </div>
  );
}
