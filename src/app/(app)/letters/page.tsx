"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, usePagedList } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { Button, Card, Badge, Field, Select, TableSkeletonRows } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { FeatureAnalytics } from "@/components/FeatureAnalytics";
import { useAnalytics } from "@/lib/useAnalytics";
import { IconFile } from "@/components/icons";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass, FilterField } from "@/components/ListFiltersCollapse";

interface Letter {
  id: string; reference_number: string; subject: string; sent_to_name: string; category_name: string;
  language: string; approval_status: string; created_by_email: string; letter_date: string;
}
interface Lookup { id: string; name: string }

export default function Letters() {
  const searchParams = useSearchParams();
  const [orgs, setOrgs] = useState<Lookup[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject: "", content: "", sent_to: "", category: "", language: "english" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [rejectRow, setRejectRow] = useState<Letter | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    // Deep-link support for the sidebar's "Create Letter" subItem.
    if (searchParams.get("action") === "create") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: analytics, loading: analyticsLoading } = useAnalytics();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters, ready: filtersReady } = usePersistedFilters("shehena.letters.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("approval_status", statusFilter);
    if (filters.category) params.set("category", filters.category);
    if (filters.sent_to) params.set("sent_to", filters.sent_to);
    if (filters.language) params.set("language", filters.language);
    const qs = params.toString();
    return qs ? `/api/v1/letters/?${qs}` : "/api/v1/letters/";
  }, [search, statusFilter, filters]);

  useEffect(() => { setPage(1); }, [listEndpoint]);
  const { items, count, loading, reload } = usePagedList<Letter>(listEndpoint, page, pageSize, filtersReady);

  const tabCountSpecs = useMemo((): TabCountSpec[] => [
    { key: "all", params: {} },
    { key: "pending", params: { approval_status: "pending" } },
    { key: "approved", params: { approval_status: "approved" } },
    { key: "rejected", params: { approval_status: "rejected" } },
    { key: "sent", params: { approval_status: "sent" } },
  ], []);
  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (filters.category) params.category = filters.category;
    if (filters.sent_to) params.sent_to = filters.sent_to;
    if (filters.language) params.language = filters.language;
    return params;
  }, [search, filters]);
  const tabCounts = useTabCounts("/api/v1/letters/", tabCountSpecs, sharedCountParams, filtersReady);
  useEffect(() => {
    api.get("/api/v1/letter-organizations/").then((r) => setOrgs(r.data.results ?? r.data)).catch(() => {});
    api.get("/api/v1/letter-categories/").then((r) => setCategories(r.data.results ?? r.data)).catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      await api.post("/api/v1/letters/", form);
      setOpen(false);
      setForm({ subject: "", content: "", sent_to: "", category: "", language: "english" });
      reload();
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Couldn't create letter.");
    } finally { setSaving(false); }
  }

  async function act(l: Letter, action: "approve" | "sign" | "mark_sent") {
    setActionErr(null);
    try { await api.post(`/api/v1/letters/${l.id}/${action}/`, {}); reload(); }
    catch (e: any) { setActionErr(e.response?.data?.detail ?? "Action failed."); }
  }

  async function reject(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setActionErr(null);
    try {
      await api.post(`/api/v1/letters/${rejectRow!.id}/reject/`, { reason: rejectReason });
      setRejectRow(null); setRejectReason(""); reload();
    } catch (e: any) { setActionErr(e.response?.data?.detail ?? "Couldn't reject."); }
    finally { setSaving(false); }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconFile /></span> Letters</h1>
          <p className="text-sm text-ink-500">Official correspondence — approve, sign and send.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/letters/organizations" className="text-sm font-semibold text-brand-600 hover:text-brand-700">Organizations & categories →</Link>
          <Button onClick={() => { setErr(null); setOpen(true); }}>+ New letter</Button>
        </div>
      </div>

      <div className="mb-6">
        <FeatureAnalytics
          loading={analyticsLoading}
          tiles={analytics ? [
            { label: "Total letters", value: analytics.letter_status.reduce((s: number, x: any) => s + x.value, 0) },
            { label: "Pending", value: analytics.kpis.letters_pending, tone: "accent" },
            { label: "Sent", value: analytics.kpis.letters_sent, tone: "success" },
            { label: "Rejected", value: analytics.letter_status.find((s: any) => s.label === "rejected")?.value ?? 0 },
          ] : []}
          breakdown={analytics ? { title: "By status", centerLabel: "letters", data: analytics.letter_status } : undefined}
        />
      </div>

      {actionErr && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{actionErr}</p>}

      <Card className="overflow-hidden">
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by reference, subject, content…"
        activeFilterCount={countActiveFilters(filters)}
        onClear={clearFilters}
        defaultOpen={countActiveFilters(filters) > 0}
        tabs={
          <ListTabRibbon
            items={[
              { key: "all", label: "All", count: tabCounts.all ?? 0 },
              { key: "pending", label: "Pending", count: tabCounts.pending ?? 0 },
              { key: "approved", label: "Approved", count: tabCounts.approved ?? 0 },
              { key: "rejected", label: "Rejected", count: tabCounts.rejected ?? 0 },
              { key: "sent", label: "Sent", count: tabCounts.sent ?? 0 },
            ]}
            value={statusFilter || "all"}
            onChange={(k) => setStatusFilter(k === "all" ? "" : k)}
          />
        }
      >
        <FilterField label="Organization">
          <select value={filters.sent_to ?? ""} onChange={(e) => setFilters((s) => ({ ...s, sent_to: e.target.value }))} className={filterFieldClass}>
            <option value="">All</option>
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </FilterField>
        <FilterField label="Category">
          <select value={filters.category ?? ""} onChange={(e) => setFilters((s) => ({ ...s, category: e.target.value }))} className={filterFieldClass}>
            <option value="">All</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FilterField>
        <FilterField label="Language">
          <select value={filters.language ?? ""} onChange={(e) => setFilters((s) => ({ ...s, language: e.target.value }))} className={filterFieldClass}>
            <option value="">All</option>
            <option value="english">English</option>
            <option value="swahili">Swahili</option>
          </select>
        </FilterField>
      </ListFilterBar>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Sent to</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={6} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No letters yet.</td></tr>
              )}
              {!loading && items.map((l) => (
                <tr key={l.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5">
                    <Link href={`/letters/${l.id}`} className="font-semibold text-brand-600 hover:text-brand-700">{l.reference_number}</Link>
                    <div className="text-xs text-ink-500">{l.subject || "(no subject)"}</div>
                  </td>
                  <td className="px-5 py-3.5 text-ink-700">{l.sent_to_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{l.category_name}</td>
                  <td className="px-5 py-3.5"><Badge value={l.approval_status} /></td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium tabular-nums text-ink-800">
                    {l.letter_date ? new Date(l.letter_date).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {l.approval_status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => act(l, "approve")} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">Approve</button>
                        <button onClick={() => { setRejectRow(l); setRejectReason(""); setActionErr(null); }} className="rounded-lg bg-error-50 px-3 py-1.5 text-xs font-semibold text-error-600 hover:bg-error-100">Reject</button>
                      </div>
                    )}
                    {l.approval_status === "approved" && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => act(l, "sign")} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-200">Sign</button>
                        <button onClick={() => act(l, "mark_sent")} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">Mark sent</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New letter"
        subtitle="Draft a letter for internal approval before it is sent.">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Subject" placeholder="e.g. Request for clearance extension" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required autoFocus />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Sent to" required value={form.sent_to} onChange={(e) => setForm({ ...form, sent_to: e.target.value })}>
              <option value="">Select…</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
            <Select label="Category" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Select…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <Select label="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            <option value="english">English</option><option value="swahili">Swahili</option>
          </Select>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Content</span>
            <textarea placeholder="Write the body of the letter…" required rows={5} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 shadow-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10" />
          </label>
          {err && <p className="text-sm text-error-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving} loadingLabel="Saving…">Create draft</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!rejectRow} onClose={() => setRejectRow(null)} title="Reject letter" tone="danger"
        subtitle={rejectRow ? `${rejectRow.reference_number} · ${rejectRow.subject}` : undefined}>
        <form onSubmit={reject} className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            This returns the letter to draft. The sender can revise and resubmit.
          </p>
          <Field label="Reason" placeholder="Why is this letter being rejected?" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required autoFocus />
          {actionErr && <p className="text-sm text-error-600">{actionErr}</p>}
          <ModalQuestion tone="danger">Reject this letter?</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setRejectRow(null)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving} loadingLabel="Rejecting…">Reject letter</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}
