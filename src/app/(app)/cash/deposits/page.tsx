"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, useList, usePagedList } from "@/lib/useList";
import { stripFilterParams, usePersistedFilters } from "@/lib/persistFilters";
import { Button, Card, Badge, TableSkeletonRows, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, countActiveFilters, filterFieldClass, FilterField } from "@/components/ListFiltersCollapse";
import { IconInvoice } from "@/components/icons";
import { money } from "@/components/cash/money";
import { formatClientName } from "@/lib/textFormatting";

interface Deposit {
  id: string;
  cash_request: string | null;
  shipping_line: string;
  shipping_line_name: string;
  container_size: number | null;
  amount: string;
  deposit_status: string;
  created_at?: string;
}

const DEPOSIT_FILTERS_KEY = "shehena.deposits.filters.v1";

export default function ContainerDeposits() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters, ready: filtersReady } = usePersistedFilters(DEPOSIT_FILTERS_KEY);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [rollover, setRollover] = useState<Deposit | null>(null);
  const [clearanceFile, setClearanceFile] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { items: lines } = useList<{ id: string; name: string }>("/api/v1/shipping-lines/?page_size=100");

  useEffect(() => { const t = setTimeout(() => setSearch(searchInput), 300); return () => clearTimeout(t); }, [searchInput]);

  function setFilter(name: string, value: string) {
    setFilters((s) => ({ ...s, [name]: value }));
  }

  const listEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    for (const [k, v] of Object.entries(stripFilterParams(filters))) params.set(k, v);
    const qs = params.toString();
    return qs ? `/api/v1/container-deposits/?${qs}` : "/api/v1/container-deposits/";
  }, [search, filters]);

  useEffect(() => { setPage(1); }, [listEndpoint]);

  const { items, count, loading, reload } = usePagedList<Deposit>(listEndpoint, page, pageSize, filtersReady);

  async function refund(d: Deposit) {
    await api.post(`/api/v1/container-deposits/${d.id}/refund/`).catch(() => {});
    reload();
  }

  async function submitRollover(e: React.FormEvent) {
    e.preventDefault();
    if (!rollover || !clearanceFile) return;
    setSaving(true);
    setErr(null);
    try {
      await api.post(`/api/v1/container-deposits/${rollover.id}/rollover/`, { clearance_file: clearanceFile });
      setRollover(null);
      setClearanceFile("");
      reload();
    } catch (e: any) {
      setErr(e.response?.data?.detail ?? "Rollover failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconInvoice /></span>
            Container deposits
          </h1>
          <p className="text-sm text-ink-500">Refundable deposits paid to shipping lines. Create one from a clearance cash request.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/settings?tab=shipping-lines">
            <Button variant="ghost">Shipping lines</Button>
          </Link>
          <Link href="/cash/create?type=clearance&container_deposit=1&from=deposits">
            <Button>+ New deposit</Button>
          </Link>
        </div>
      </div>

      <Card className="overflow-visible">
        <ListFilterBar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Search shipping line…"
          activeFilterCount={countActiveFilters(filters)}
          onClear={clearFilters}
          defaultOpen={countActiveFilters(filters) > 0}
        >
          <FilterField label="Shipping line">
            <select value={filters.shipping_line ?? ""} onChange={(e) => setFilter("shipping_line", e.target.value)} className={filterFieldClass}>
              <option value="">All</option>
              {lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </FilterField>
          <FilterField label="Status">
            <select value={filters.deposit_status ?? ""} onChange={(e) => setFilter("deposit_status", e.target.value)} className={filterFieldClass}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="cleared">Cleared</option>
              <option value="rolled_over">Rolled over</option>
              <option value="refunded">Refunded</option>
            </select>
          </FilterField>
        </ListFilterBar>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="px-5 py-3">Shipping line</th>
                <th className="px-5 py-3">Size</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Linked request</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={6} />}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-400">
                    No container deposits yet.{" "}
                    <Link href="/cash/create?type=clearance&container_deposit=1&from=deposits" className="font-semibold text-brand-600 hover:text-brand-700">
                      Create a deposit request
                    </Link>
                  </td>
                </tr>
              )}
              {!loading && items.map((d) => (
                <tr key={d.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5 font-medium text-ink-800">{d.shipping_line_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{d.container_size ? `${d.container_size}ft` : "—"}</td>
                  <td className="px-5 py-3.5 text-ink-700">{money(d.amount)}</td>
                  <td className="px-5 py-3.5"><Badge value={d.deposit_status} /></td>
                  <td className="px-5 py-3.5">
                    {d.cash_request ? <Link href={`/cash/${d.cash_request}`} className="font-semibold text-brand-600 hover:text-brand-700">View request</Link> : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {["pending", "paid"].includes(d.deposit_status) && (
                      <div className="flex justify-end gap-2">
                        <RowActionButton tone="ink" onClick={() => { setRollover(d); setClearanceFile(""); setErr(null); }}>Roll over</RowActionButton>
                        <RowActionButton onClick={() => refund(d)}>Refund</RowActionButton>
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

      <Modal open={!!rollover} onClose={() => setRollover(null)} title="Roll over deposit"
        subtitle={rollover ? `Move ${rollover.shipping_line_name} · ${money(rollover.amount)} onto a clearance file.` : undefined}>
        <form onSubmit={submitRollover} className="space-y-4">
          <SearchableSelect
            label="Target clearance file *"
            placeholder="Type a file number…"
            value={clearanceFile}
            onChange={setClearanceFile}
            endpoint="/api/v1/clearance-files/"
            minSearchLength={1}
            emptyHint="Type a file number, BL, or client name to search…"
            mapItem={(f: { id: string; file_number: string; client_name?: string }) => {
              const client = formatClientName(f.client_name) || f.client_name;
              return {
                value: f.id,
                label: client ? `${f.file_number} · ${client}` : f.file_number,
                description: client,
              };
            }}
          />
          {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={() => setRollover(null)}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={!clearanceFile}>Confirm rollover</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
