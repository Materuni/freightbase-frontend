"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { consoleApi, apiError, day, relative, money, useCan } from "@/lib/console";
import { Card } from "@/components/primitives";
import { Pagination } from "@/components/Pagination";
import { ListTabRibbon } from "@/components/ListFiltersCollapse";
import { PageTitle, StatePill } from "@/components/console/bits";

interface Row {
  id: string; name: string; subdomain: string; status: string; schema_status: string;
  subscription_status: string | null; plan_name: string; trial_ends_at: string | null;
  current_period_end: string | null; users: number; last_active: string | null; created_at: string;
  contact_email: string; monthly_price?: string; currency?: string;
}

const TABS = [
  { key: "", label: "All" },
  { key: "active", label: "Paying" },
  { key: "trialing", label: "On trial" },
  { key: "expired", label: "Trial ended" },
  { key: "past_due", label: "Past due" },
  { key: "suspended", label: "Suspended" },
  { key: "setup_problems", label: "Setup problems" },
];
const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-4 py-3 align-top text-sm";

export default function ConsoleWorkspaces() {
  const router = useRouter();
  const showMoney = useCan("view_money");
  const [tab, setTab] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("status");
    if (wanted && TABS.some((t) => t.key === wanted)) setTab(wanted);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    consoleApi.get("/workspaces/", { params: { status: tab || undefined, search: search || undefined, order, page, page_size: pageSize } })
      .then((r) => { if (live) { setRows(r.data.results ?? []); setCount(r.data.count ?? 0); setError(null); } })
      .catch((e) => { if (live) setError(apiError(e, "Couldn't load workspaces.")); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [tab, search, order, page, pageSize]);

  return (
    <div>
      <PageTitle title="Workspaces" subtitle="Every company on Shehena, with its plan, state and activity." />
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-4 py-3">
          <ListTabRibbon items={TABS.map((t) => ({ key: t.key || "all", label: t.label }))} value={tab || "all"}
            onChange={(k) => { setTab(k === "all" ? "" : k); setPage(1); }} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name, subdomain, email, phone…"
              className="h-9 w-64 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm outline-none focus:border-brand-500 focus:bg-white" />
            <select value={order} onChange={(e) => setOrder(e.target.value)} aria-label="Order"
              className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-sm text-ink-700">
              <option value="newest">Newest first</option>
              <option value="last_active">Recently active</option>
              <option value="trial_end">Trial ending soonest</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>
        {error && <p className="m-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-ink-200 bg-ink-50">
              <tr>
                <th className={th}>Workspace</th>
                <th className={th}>State</th>
                <th className={th}>Plan</th>
                <th className={th}>Trial ends / paid until</th>
                <th className={th}>Users</th>
                <th className={th}>Last active</th>
                <th className={th}>Signed up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-400">Loading…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-400">No workspaces here.</td></tr>}
              {rows.map((w) => (
                <tr key={w.id} onClick={() => router.push(`/workspaces/${w.id}`)} className="cursor-pointer hover:bg-ink-50/60">
                  <td className={td}>
                    <span className="block font-semibold text-ink-900">{w.name}</span>
                    <span className="block text-xs text-ink-500">{w.subdomain}{w.contact_email ? ` · ${w.contact_email}` : ""}</span>
                  </td>
                  <td className={td}><StatePill w={w} /></td>
                  <td className={td}>
                    <span className="text-ink-800">{w.plan_name}</span>
                    {showMoney && w.monthly_price ? <span className="block text-xs text-ink-500">{money(w.monthly_price, w.currency)}/month</span> : null}
                  </td>
                  <td className={`${td} whitespace-nowrap text-ink-700`}>
                    {w.subscription_status === "active" ? day(w.current_period_end) : w.trial_ends_at ? (
                      <>{day(w.trial_ends_at)}<span className="block text-xs text-ink-500">{relative(w.trial_ends_at)}</span></>
                    ) : "—"}
                  </td>
                  <td className={`${td} tabular-nums text-ink-700`}>{w.users}</td>
                  <td className={`${td} whitespace-nowrap text-ink-700`}>{relative(w.last_active)}</td>
                  <td className={`${td} whitespace-nowrap text-ink-700`}>{day(w.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>
    </div>
  );
}
