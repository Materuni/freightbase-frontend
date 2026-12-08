"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE } from "@/lib/useList";
import { Card } from "@/components/primitives";
import { formatBranchMoney, formatDay } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";
import { FilterDateRange, ListFilterBar, ListTabRibbon, countActiveFilters } from "@/components/ListFiltersCollapse";
import { ListCardHeader } from "@/components/ListCardHeader";
import { Pagination } from "@/components/Pagination";

interface DailyRow {
  branch: string;
  branch_name: string;
  branch_code: string;
  date: string;
  closing_tzs: string | null;
  closing_usd: string | null;
  closing_zmw: string | null;
  money_in: Record<string, string>;
  money_out: Record<string, string>;
}

interface DailyResponse {
  date_from: string;
  date_to: string;
  branches: { id: string; name: string; branch_code: string; days: number }[];
  count: number;
  results: DailyRow[];
}

const CURRENCIES = ["TZS", "USD", "ZMW"] as const;

function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function amount(value: string | null | undefined, currency: string) {
  if (value == null) return <span className="text-ink-300">—</span>;
  const n = Number(value);
  return <span className={n < 0 ? "text-error-600" : ""}>{formatBranchMoney(n, currency).replace(`${currency} `, "")}</span>;
}

/** Money in and out on the day, one line per currency that moved. */
function Movement({ row }: { row: DailyRow }) {
  const lines = CURRENCIES.filter((c) => row.money_in[c] || row.money_out[c]);
  if (lines.length === 0) return <span className="text-ink-300">—</span>;
  return (
    <div className="space-y-0.5">
      {lines.map((c) => (
        <div key={c} className="whitespace-nowrap text-xs tabular-nums">
          <span className="mr-1.5 font-medium text-ink-500">{c}</span>
          {row.money_in[c] && <span className="text-success-700">+{formatBranchMoney(row.money_in[c], c).replace(`${c} `, "")}</span>}
          {row.money_in[c] && row.money_out[c] && <span className="text-ink-300"> · </span>}
          {row.money_out[c] && <span className="text-error-600">−{formatBranchMoney(row.money_out[c], c).replace(`${c} `, "")}</span>}
        </div>
      ))}
    </div>
  );
}

export default function DailyBranchBalancesPage() {
  const thirtyDaysAgo = useMemo(() => isoDay(new Date(Date.now() - 30 * 86400000)), []);
  const [branchTab, setBranchTab] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [data, setData] = useState<DailyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    api.get("/api/v1/branches/daily-balances/", {
      params: {
        branch: branchTab === "all" ? undefined : branchTab,
        search: search || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page, page_size: pageSize,
      },
    })
      .then((r) => { if (live) setData(r.data); })
      .catch(() => { if (live) setError("Couldn't load daily balances."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [branchTab, search, dateFrom, dateTo, page, pageSize]);

  const branches = data?.branches ?? [];
  const totalDays = branches.reduce((n, b) => n + b.days, 0);
  const activeFilters = countActiveFilters({ from: dateFrom === thirtyDaysAgo ? "" : dateFrom, to: dateTo });
  const rows = data?.results ?? [];

  return (
    <div>
      <Link href="/branches" className="mb-3 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>

      <Card className="overflow-visible">
        <ListCardHeader
          title="Daily branch balances"
          subtitle="End-of-day cash position by branch in TZS, USD and ZMW, from approved transactions."
          icon={<IconBuilding className="h-5 w-5" />}
        />
        <ListFilterBar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Search branch name or code…"
          activeFilterCount={activeFilters}
          onClear={() => { setDateFrom(thirtyDaysAgo); setDateTo(""); setPage(1); }}
          tabs={
            <ListTabRibbon
              items={[
                { key: "all", label: "All branches", count: totalDays },
                ...branches.map((b) => ({ key: b.id, label: b.name, count: b.days })),
              ]}
              value={branchTab}
              onChange={(k) => { setBranchTab(k); setPage(1); }}
            />
          }
        >
          <FilterDateRange
            label="Day"
            after={dateFrom}
            before={dateTo}
            onAfter={(v) => { setDateFrom(v); setPage(1); }}
            onBefore={(v) => { setDateTo(v); setPage(1); }}
          />
        </ListFilterBar>

        {error && <p className="m-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-5 py-3">Branch</th>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Closing TZS</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Closing USD</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Closing ZMW</th>
                <th className="whitespace-nowrap px-4 py-3">Moved that day</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">Loading balances…</td></tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No approved transactions on any day in this range.</td></tr>
              )}
              {rows.map((r) => (
                <tr key={`${r.branch}-${r.date}`} className="border-b border-ink-100 align-top last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3">
                    <Link href={`/branches/${r.branch}`} className="block max-w-[200px] truncate font-semibold text-ink-900 hover:text-brand-600" title={r.branch_name}>{r.branch_name}</Link>
                    <span className="block text-xs text-ink-500">{r.branch_code}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-600">{formatDay(r.date)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{amount(r.closing_tzs, "TZS")}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{amount(r.closing_usd, "USD")}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{amount(r.closing_zmw, "ZMW")}</td>
                  <td className="px-4 py-3"><Movement row={r} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={data?.count ?? 0}
          onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </Card>
    </div>
  );
}
