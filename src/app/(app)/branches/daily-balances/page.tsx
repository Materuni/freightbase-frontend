"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Card, Select } from "@/components/primitives";
import { formatBranchMoney, type Branch } from "@/components/branches/types";
import { IconBuilding, IconSearch } from "@/components/icons";

interface DailyRow {
  branchId: string;
  branchName: string;
  branchCode: string;
  currency: string;
  currentBalance: string;
  daily: { date: string; closing_balance: string }[];
}

export default function DailyBranchBalancesPage() {
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [currency, setCurrency] = useState("TZS");
  const [rows, setRows] = useState<DailyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [branchTab, setBranchTab] = useState("");

  useEffect(() => {
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    api.get(ep).then((r) => setBranches(r.data.results ?? r.data)).catch(() => setBranches([]));
  }, [canViewAll]);

  useEffect(() => {
    if (branches.length === 0) { setRows([]); setLoading(false); return; }
    setLoading(true);
    Promise.all(
      branches.map(async (b) => {
        const { data } = await api.get(`/api/v1/branches/${b.id}/daily-balance/?currency=${currency}`);
        return {
          branchId: b.id,
          branchName: b.name,
          branchCode: b.branch_code,
          currency,
          currentBalance: data.current_balance,
          daily: data.daily_closing_balances ?? [],
        };
      }),
    )
      .then(setRows)
      .finally(() => setLoading(false));
  }, [branches, currency]);

  const filtered = useMemo(() => {
    let list = rows;
    if (branchTab) list = list.filter((r) => r.branchId === branchTab);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((r) => r.branchName.toLowerCase().includes(q) || r.branchCode.toLowerCase().includes(q));
    }
    return list;
  }, [rows, branchTab, search]);

  const money = (v: string) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <div>
      <Link href="/branches" className="text-sm font-semibold text-brand-600 hover:underline">← Branches</Link>
      <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconBuilding className="h-5 w-5" /></span> Daily branch balances
      </h1>
      <p className="mb-6 text-sm text-ink-500">Closing balances derived from approved transactions.</p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search branch…"
            className="w-full rounded-xl border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10" />
        </div>
        <Select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-32">
          <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
        </Select>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setBranchTab("")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${!branchTab ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600"}`}>
          All ({rows.length})
        </button>
        {branches.map((b) => (
          <button key={b.id} onClick={() => setBranchTab(b.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${branchTab === b.id ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600"}`}>
            {b.branch_code}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-ink-400">Loading balances…</p>}

      <div className="space-y-4">
        {filtered.map((r) => (
          <Card key={r.branchId} className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <Link href={`/branches/${r.branchId}`} className="font-bold text-brand-600 hover:underline">{r.branchName}</Link>
                <div className="text-xs text-ink-500">{r.branchCode}</div>
              </div>
              <div className="text-sm font-bold text-ink-900">
                Current: {formatBranchMoney(r.currentBalance, currency)}
              </div>
            </div>
            {r.daily.length === 0 ? (
              <p className="text-sm text-ink-400">No {currency} history yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {r.daily.slice(-8).map((d) => (
                  <div key={d.date} className="rounded-lg border border-ink-100 px-2 py-1.5 text-xs">
                    <div className="text-ink-400">{d.date}</div>
                    <div className="font-semibold text-ink-800">{money(d.closing_balance)}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
