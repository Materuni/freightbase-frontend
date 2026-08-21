"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useList } from "@/lib/useList";
import { Button, Card, Badge } from "@/components/primitives";
import { IconFile } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { SearchableSelect } from "@/components/SearchableSelect";
import { downloadPostFile } from "@/lib/download";
import { ListFilterBar, countActiveFilters, filterFieldClass } from "@/components/ListFiltersCollapse";
import type { ClearanceFile, ClearanceStatusCatalogItem } from "@/components/clearance/types";
import { formatClearanceDate, titleCase } from "@/components/clearance/format";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";

type ListTab = "all" | "my";

function truncate(value: string | null | undefined, max = 28) {
  if (!value) return "—";
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export default function ClearanceFilesPage() {
  const [items, setItems] = useState<ClearanceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [clientLabel, setClientLabel] = useState("");
  const [blFilter, setBlFilter] = useState("");
  const [containerFilter, setContainerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [catalogStatus, setCatalogStatus] = useState("");
  const [etaAfter, setEtaAfter] = useState("");
  const [etaBefore, setEtaBefore] = useState("");
  const [createdAfter, setCreatedAfter] = useState("");
  const [createdBefore, setCreatedBefore] = useState("");
  const [exporting, setExporting] = useState(false);

  const { items: fileTypes } = useList<{ id: string; name: string }>("/api/v1/clearance-file-types/");
  const { items: catalog } = useList<ClearanceStatusCatalogItem>("/api/v1/clearance-status-catalog/");

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listParams = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (clientFilter) params.set("client", clientFilter);
    if (blFilter) params.set("bill_of_lading", blFilter);
    if (containerFilter) params.set("container_or_chasis", containerFilter);
    if (statusFilter) params.set("file_status", statusFilter);
    if (typeFilter) params.set("file_type", typeFilter);
    if (catalogStatus) params.set("latest_clearance_status_id", catalogStatus);
    if (etaAfter) params.set("eta_date_after", etaAfter);
    if (etaBefore) params.set("eta_date_before", etaBefore);
    if (createdAfter) params.set("created_date_after", createdAfter);
    if (createdBefore) params.set("created_date_before", createdBefore);
    if (tab === "my") params.set("mine", "true");
    return params;
  }, [
    search, clientFilter, blFilter, containerFilter, statusFilter, typeFilter,
    catalogStatus, etaAfter, etaBefore, createdAfter, createdBefore, tab,
  ]);

  const listEndpoint = useMemo(() => {
    const qs = listParams.toString();
    return qs ? `/api/v1/clearance-files/?${qs}` : "/api/v1/clearance-files/";
  }, [listParams]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAllListItems<ClearanceFile>(listEndpoint)
      .then(setItems)
      .catch((e: { response?: { data?: { detail?: string } } }) => {
        setItems([]);
        const detail = e.response?.data?.detail;
        setError(typeof detail === "string" ? detail : "Failed to load clearance files.");
      })
      .finally(() => setLoading(false));
  }, [listEndpoint]);

  const catalogOptions = useMemo(
    () => catalog.map((s) => ({
      value: s.id,
      label: s.department_type ? `${titleCase(s.name)} (${titleCase(s.department_type)})` : titleCase(s.name),
    })),
    [catalog],
  );

  async function exportPdf() {
    setExporting(true);
    setError(null);
    try {
      const qs = listParams.toString();
      const url = qs
        ? `/api/v1/clearance-files/batch-report/?${qs}`
        : "/api/v1/clearance-files/batch-report/";
      await downloadPostFile(url, {}, "clearance_status_batch.pdf");
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      setError(err.response?.data?.detail || "Failed to export clearance report.");
    } finally {
      setExporting(false);
    }
  }

  const tabs: { key: ListTab; label: string }[] = [
    { key: "all", label: "All files" },
    { key: "my", label: "My files" },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconFile /></span>
            Clearance files
          </h1>
          <p className="text-sm text-ink-500">Manage clearance files and transfers</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" className="border border-ink-200" disabled={exporting || loading} onClick={exportPdf}>
            {exporting ? "Exporting…" : "Export clearance"}
          </Button>
          <Link href="/clearance/create"><Button>+ Create file</Button></Link>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <ListFilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search file #, BL, client…"
        activeFilterCount={countActiveFilters({
          clientFilter, blFilter, containerFilter, statusFilter, typeFilter,
          catalogStatus, etaAfter, etaBefore, createdAfter, createdBefore,
        })}
        onClear={() => {
          setClientFilter(""); setClientLabel(""); setBlFilter(""); setContainerFilter("");
          setStatusFilter(""); setTypeFilter(""); setCatalogStatus("");
          setEtaAfter(""); setEtaBefore(""); setCreatedAfter(""); setCreatedBefore("");
        }}
      >
        <SearchableSelect
          placeholder="Client"
          value={clientFilter}
          onChange={(v, opt) => { setClientFilter(v); setClientLabel(opt?.label ?? ""); }}
          endpoint="/api/v1/clients/"
          minSearchLength={1}
          mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
          formatLabel={formatClientName}
          initialOption={clientFilter ? { value: clientFilter, label: clientLabel || "Selected client" } : null}
          emptyHint="Type a client name to search…"
        />
        <input value={blFilter} onChange={(e) => setBlFilter(e.target.value)}
          placeholder="Bill of lading" className={filterFieldClass} />
        <input value={containerFilter} onChange={(e) => setContainerFilter(e.target.value)}
          placeholder="Container or chassis" className={filterFieldClass} />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={filterFieldClass}>
          <option value="">File type: All</option>
          {fileTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Status: All</option>
          <option value="Opened">Opened</option>
          <option value="Not Assigned">Not Assigned</option>
          <option value="Sent">Sent</option>
          <option value="Assigned">Assigned</option>
          <option value="Submitted">Submitted</option>
          <option value="Pending">Pending</option>
          <option value="Pending_under_finance">Pending under finance</option>
          <option value="Pending_under_md">Pending under MD</option>
          <option value="Closed">Closed</option>
        </select>
        <SearchableSelect
          placeholder="Latest clearance status"
          value={catalogStatus}
          onChange={setCatalogStatus}
          options={catalogOptions}
          minSearchLength={0}
        />
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-500">ETA from</span>
          <input type="date" value={etaAfter} onChange={(e) => setEtaAfter(e.target.value)} className={filterFieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-500">ETA to</span>
          <input type="date" value={etaBefore} onChange={(e) => setEtaBefore(e.target.value)} className={filterFieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-500">Created from</span>
          <input type="date" value={createdAfter} onChange={(e) => setCreatedAfter(e.target.value)} className={filterFieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-500">Created to</span>
          <input type="date" value={createdBefore} onChange={(e) => setCreatedBefore(e.target.value)} className={filterFieldClass} />
        </label>
      </ListFilterBar>

      {error && (
        <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-4 py-3">File</th>
                <th className="whitespace-nowrap px-4 py-3">Client</th>
                <th className="whitespace-nowrap px-4 py-3">BL</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3">Clearance status</th>
                <th className="whitespace-nowrap px-4 py-3">ETA</th>
                <th className="whitespace-nowrap px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">Loading clearance files…</td></tr>
              )}
              {!loading && items.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">
                  {error ? "Couldn't load clearance files." : "No clearance files match."}
                </td></tr>
              )}
              {!loading && items.map((r) => {
                const clearanceStatus = titleCase(r.latest_clearance_status) || "—";
                const clientLabel = formatClientName(r.client_name) || r.client_name || "—";
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link href={`/clearance/${r.id}`} className="font-semibold text-brand-600 hover:text-brand-700" title={r.file_number}>
                        {r.file_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-700" title={clientLabel}>
                      {truncate(clientLabel, 28)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={r.bl_number}>
                      {truncate(r.bl_number, 16)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3"><Badge value={r.file_status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={clearanceStatus}>
                      {truncate(clearanceStatus, 22)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatClearanceDate(r.opened_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatClearanceDate(r.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
