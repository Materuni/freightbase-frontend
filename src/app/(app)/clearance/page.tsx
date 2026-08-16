"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useList } from "@/lib/useList";
import { Button, Card, Badge } from "@/components/primitives";
import { IconFile, IconSearch } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import type { ClearanceFile } from "@/components/clearance/types";

type ListTab = "all" | "my";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "—";
  }
}

function truncate(value: string | null | undefined, max = 28) {
  if (!value) return "—";
  return value.length > max ? `${value.slice(0, max)}…` : value;
}


export default function ClearanceFilesPage() {
  const email = useAuth((s) => s.email);
  const [items, setItems] = useState<ClearanceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const { items: fileTypes } = useList<{ id: string; name: string }>("/api/v1/clearance-file-types/");

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("file_status", statusFilter);
    if (typeFilter) params.set("file_type", typeFilter);
    if (priorityFilter) params.set("priority", priorityFilter);
    const qs = params.toString();
    return qs ? `/api/v1/clearance-files/?${qs}` : "/api/v1/clearance-files/";
  }, [search, statusFilter, typeFilter, priorityFilter]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAllListItems<ClearanceFile>(listEndpoint)
      .then(setItems)
      .catch((e: any) => {
        setItems([]);
        const detail = e.response?.data?.detail;
        setError(typeof detail === "string" ? detail : "Failed to load clearance files.");
      })
      .finally(() => setLoading(false));
  }, [listEndpoint]);

  const displayed = useMemo(() => {
    if (tab === "my" && email) return items.filter((r) => r.assigned_to_email === email);
    return items;
  }, [items, tab, email]);

  const counts = useMemo(() => ({
    all: items.length,
    my: email ? items.filter((r) => r.assigned_to_email === email).length : 0,
  }), [items, email]);

  const tabs: { key: ListTab; label: string; count: number }[] = [
    { key: "all", label: "All files", count: counts.all },
    { key: "my", label: "My files", count: counts.my },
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
          <Link href="/clearance/workflow-types" className="text-sm font-semibold text-brand-600 hover:underline">
            Workflow types →
          </Link>
          <Link href="/clearance/create"><Button>+ Create file</Button></Link>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search file #, BL, client…"
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none">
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
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none">
          <option value="">Type: All</option>
          {fileTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none">
          <option value="">Priority: All</option>
          <option value="standard">Standard</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-4 py-3">File number</th>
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
              {!loading && displayed.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">
                  {error ? "Couldn't load clearance files." : "No clearance files match."}
                </td></tr>
              )}
              {!loading && displayed.map((r) => {
                const clearanceStatus = r.latest_clearance_status || "—";
                return (
                  <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link href={`/clearance/${r.id}`} className="font-semibold text-brand-600 hover:underline" title={r.file_number}>
                        {r.file_number}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={r.bl_number}>
                      {truncate(r.bl_number, 16)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3"><Badge value={r.file_status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-600" title={clearanceStatus}>
                      {truncate(clearanceStatus, 22)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatDate(r.opened_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-500">{formatDate(r.created_at)}</td>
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
