"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DEFAULT_PAGE_SIZE, useList, usePagedList } from "@/lib/useList";
import { stripFilterParams, usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Button, Card, Select } from "@/components/primitives";
import { IconFile } from "@/components/icons";
import { SearchableSelect } from "@/components/SearchableSelect";
import { downloadPostFile } from "@/lib/download";
import { Pagination } from "@/components/Pagination";
import { NumberedCell } from "@/components/NumberedCell";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass, FilterDateRange, FilterField } from "@/components/ListFiltersCollapse";
import type { ClearanceFile, ClearanceStatusCatalogItem } from "@/components/clearance/types";
import { formatClearanceDate, titleCase } from "@/components/clearance/format";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

type ListTab = "all" | "my";
const CLEARANCE_FILTERS_KEY = "shehena.clearance.filters.v1";

/** Where the file sits in the workflow, as plain words: no badge, no dot, no
 * background. Only the colour of the words changes, and only where the state
 * means something to act on or to stop reading — waiting on someone (amber),
 * finished (green), deleted (red). Everything else is ordinary grey text. */
const STATUS_TEXT: Record<string, string> = {
  Pending: "text-warning-700", Pending_under_finance: "text-warning-700", Pending_under_md: "text-warning-700",
  Closed: "text-success-700", Delete: "text-error-600",
};

function StatusWords({ value }: { value: string }) {
  const label = value === "Pending_under_md" ? "Pending under MD" : titleCase(value.replace(/_/g, " ")) || "—";
  return <span className={STATUS_TEXT[value] ?? "text-ink-600"}>{label}</span>;
}

function truncate(value: string | null | undefined, max = 28) {
  if (!value) return "—";
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export default function ClearanceFilesPage() {
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters, ready: filtersReady } = usePersistedFilters(CLEARANCE_FILTERS_KEY);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const { items: fileTypes } = useList<{ id: string; name: string }>("/api/v1/clearance-file-types/");
  const { items: catalog } = useList<ClearanceStatusCatalogItem>("/api/v1/clearance-status-catalog/");

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  function setFilter(name: string, value: string, label?: string) {
    setFilters((s) => {
      const next = { ...s, [name]: value };
      if (label !== undefined) next[`${name}__label`] = label;
      if (!value) delete next[`${name}__label`];
      return next;
    });
  }

  const listParams = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    for (const [k, v] of Object.entries(stripFilterParams(filters))) params.set(k, v);
    if (tab === "my") params.set("mine", "true");
    return params;
  }, [search, filters, tab]);

  const listEndpoint = useMemo(() => {
    const qs = listParams.toString();
    return qs ? `/api/v1/clearance-files/?${qs}` : "/api/v1/clearance-files/";
  }, [listParams]);

  useEffect(() => { setPage(1); }, [listEndpoint]);

  const { items, count, loading, error } = usePagedList<ClearanceFile>(listEndpoint, page, pageSize, filtersReady);

  const tabCountSpecs = useMemo((): TabCountSpec[] => [
    { key: "all", params: {} },
    { key: "my", params: { mine: "true" } },
  ], []);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    Object.assign(params, stripFilterParams(filters));
    return params;
  }, [search, filters]);
  const tabCounts = useTabCounts("/api/v1/clearance-files/", tabCountSpecs, sharedCountParams, filtersReady);

  // The file's own year (the "2026" of 406/2026), newest first.
  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => String(now - i));
  }, []);

  const catalogOptions = useMemo(
    () => catalog.map((s) => ({
      value: s.id,
      label: s.department_type ? `${titleCase(s.name)} (${titleCase(s.department_type)})` : titleCase(s.name),
    })),
    [catalog],
  );

  async function exportPdf() {
    setExporting(true);
    setExportError(null);
    try {
      const qs = listParams.toString();
      const url = qs
        ? `/api/v1/clearance-files/batch-report/?${qs}`
        : "/api/v1/clearance-files/batch-report/";
      await downloadPostFile(url, {}, "clearance_status_batch.pdf");
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setExportError(err.response?.data?.detail || "Failed to export clearance report.");
    } finally {
      setExporting(false);
    }
  }

  const tabs: { key: ListTab; label: string; count?: number }[] = [
    { key: "all", label: "All files", count: tabCounts.all ?? 0 },
    { key: "my", label: "My files", count: tabCounts.my ?? 0 },
  ];

  return (
    <div>
      {(exportError || error) && (
        <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{exportError || error}</p>
      )}

      <Card className="overflow-visible">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>
              <span className="text-brand-500"><IconFile /></span>
              Clearance files
            </h1>
            <p className={LIST_CARD_SUBTITLE}>Manage clearance files and transfers</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="border border-ink-200" disabled={exporting || loading} onClick={exportPdf}>
              {exporting ? "Exporting…" : "Export clearance"}
            </Button>
            <Link href="/clearance/create"><Button>+ Create file</Button></Link>
          </div>
        </div>
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search file number (406/2026), BL, client…"
        activeFilterCount={countActiveFilters(filters)}
        onClear={clearFilters}
        defaultOpen={countActiveFilters(filters) > 0}
        tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
      >
        <SearchableSelect
          label="Client"
          placeholder="Type a client name…"
          value={filters.client ?? ""}
          onChange={(v, opt) => setFilter("client", v, opt?.label)}
          endpoint="/api/v1/clients/"
          minSearchLength={1}
          mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
          formatLabel={formatClientName}
          initialOption={filters.client ? { value: filters.client, label: filters.client__label || "Selected client" } : null}
          emptyHint="Type a client name to search…"
        />
        <FilterField label="Bill of lading">
          <input value={filters.bill_of_lading ?? ""} onChange={(e) => setFilter("bill_of_lading", e.target.value)}
            placeholder="Search BL…" className={filterFieldClass} />
        </FilterField>
        <FilterField label="Container or chassis">
          <input value={filters.container_or_chasis ?? ""} onChange={(e) => setFilter("container_or_chasis", e.target.value)}
            placeholder="Search container…" className={filterFieldClass} />
        </FilterField>
        <FilterField label="Year">
          <Select value={filters.file_year ?? ""} onChange={(e) => setFilter("file_year", e.target.value)}>
            <option value="">All years</option>
            {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </FilterField>
        <FilterField label="File type">
          <Select value={filters.file_type ?? ""} onChange={(e) => setFilter("file_type", e.target.value)}>
            <option value="">All</option>
            {fileTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </FilterField>
        <FilterField label="Status">
          <Select value={filters.file_status ?? ""} onChange={(e) => setFilter("file_status", e.target.value)}>
            <option value="">All</option>
            <option value="Opened">Opened</option>
            <option value="Not Assigned">Not Assigned</option>
            <option value="Sent">Sent</option>
            <option value="Assigned">Assigned</option>
            <option value="Submitted">Submitted</option>
            <option value="Pending">Pending</option>
            <option value="Pending_under_finance">Pending under finance</option>
            <option value="Pending_under_md">Pending under MD</option>
            <option value="Closed">Closed</option>
          </Select>
        </FilterField>
        <SearchableSelect
          label="Latest clearance status"
          placeholder="All statuses"
          value={filters.latest_clearance_status_id ?? ""}
          onChange={(v, opt) => setFilter("latest_clearance_status_id", v, opt?.label)}
          options={catalogOptions}
          minSearchLength={0}
          initialOption={filters.latest_clearance_status_id ? { value: filters.latest_clearance_status_id, label: filters.latest_clearance_status_id__label || "Selected status" } : null}
        />
        <FilterDateRange
          label="ETA"
          after={filters.eta_date_after ?? ""}
          before={filters.eta_date_before ?? ""}
          onAfter={(v) => setFilter("eta_date_after", v)}
          onBefore={(v) => setFilter("eta_date_before", v)}
        />
        <FilterDateRange
          label="Date created"
          after={filters.created_date_after ?? ""}
          before={filters.created_date_before ?? ""}
          onAfter={(v) => setFilter("created_date_after", v)}
          onBefore={(v) => setFilter("created_date_before", v)}
        />
      </ListFilterBar>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-4 py-3">File</th>
                <th className="whitespace-nowrap px-4 py-3">BL</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3">Clearance status</th>
                <th className="whitespace-nowrap px-4 py-3">ETA</th>
                <th className="whitespace-nowrap px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">Loading clearance files…</td></tr>
              )}
              {!loading && items.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">
                  {error ? "Couldn't load clearance files." : "No clearance files match."}
                </td></tr>
              )}
              {!loading && items.map((r) => {
                const clearanceStatus = titleCase(r.latest_clearance_status) || "—";
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="px-4 py-3">
                      <NumberedCell href={`/clearance/${r.id}`} number={r.file_ref} client={r.client_name} icon={<IconFile />} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={r.bl_number}>
                      {truncate(r.bl_number, 16)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3"><StatusWords value={r.file_status} /></td>
                    {/* The latest clearance status is what people open this list
                        for: it carries the weight, in dark semibold words. */}
                    <td className={`whitespace-nowrap px-4 py-3 ${r.latest_clearance_status ? "font-semibold text-ink-900" : "text-ink-400"}`} title={clearanceStatus}>
                      {truncate(clearanceStatus, 28)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-600">{formatClearanceDate(r.opened_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-600">{formatClearanceDate(r.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>
    </div>
  );
}
