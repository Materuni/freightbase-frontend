"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DEFAULT_PAGE_SIZE, paginateLocal } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { usePermissions } from "@/lib/permissions";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { balanceEffect, formatBranchMoney, isPendingApproval, transactionMeta, type Branch, type BranchTransaction } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Pagination } from "@/components/Pagination";
import { ListFilterBar, ListTabRibbon, countActiveFilters, FilterField } from "@/components/ListFiltersCollapse";
import { Select } from "@/components/primitives";
import { ListCardHeader } from "@/components/ListCardHeader";

type TabKey = "all" | "pending" | "deposits" | "transfers" | "expenses";

const CURRENCIES = ["TZS", "USD", "ZMW"];
const BALANCE_FIELD = { TZS: "balance_tzs", USD: "balance_usd", ZMW: "balance_kwacha" } as const;

function signed(n: number, currency: string) {
  const v = formatBranchMoney(Math.abs(n), currency).replace(`${currency} `, "");
  return n > 0 ? `+${v}` : n < 0 ? `−${v}` : v;
}

export default function BranchTransactionsPage() {
  const searchParams = useSearchParams();
  const branchFromUrl = searchParams.get("branch") ?? "";
  const [txns, setTxns] = useState<BranchTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [tab, setTab] = useState<TabKey>("all");
  const [search, setSearch] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters } = usePersistedFilters("shehena.branch-txns.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const branchId = filters.branch || branchFromUrl;

  const load = () => {
    setLoading(true);
    fetchAllListItems<BranchTransaction>("/api/v1/branch-transactions/")
      .then(setTxns)
      .catch(() => setTxns([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const ep = canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/";
    fetchAllListItems<Branch>(ep).then(setBranches).catch(() => {});
  }, [canViewAll]);

  useEffect(() => {
    if (branchFromUrl) setFilters((s) => ({ ...s, branch: branchFromUrl }));
  }, [branchFromUrl, setFilters]);

  const filtered = useMemo(() => {
    let rows = txns;
    if (branchId) rows = rows.filter((t) => t.branch === branchId);
    if (tab === "pending") rows = rows.filter(isPendingApproval);
    if (tab === "deposits") rows = rows.filter((t) => t.transaction_type === "deposit");
    if (tab === "transfers") rows = rows.filter((t) => t.transaction_type === "transfer_out" || t.transaction_type === "transfer_in");
    if (tab === "expenses") rows = rows.filter((t) => t.transaction_type === "expense" || t.transaction_type === "external_payment");
    if (filters.currency) rows = rows.filter((t) => t.currency === filters.currency);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((t) =>
        transactionMeta(t.transaction_type).label.toLowerCase().includes(q) ||
        t.currency.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.branch_name ?? "").toLowerCase().includes(q) ||
        (t.destination_branch_name ?? "").toLowerCase().includes(q) ||
        (t.created_by_name ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [txns, tab, branchId, search, filters.currency]);

  // Money in, out and net per currency for the rows in view — only what
  // actually moved a balance (approved, and not a bank payment or the
  // reversal of one), by the server's `balance_effect`.
  const totals = useMemo(() => {
    // Every currency is listed, even with nothing in it, so a zero reads as
    // "nothing moved" rather than the currency being forgotten.
    const shown = filters.currency ? [filters.currency] : CURRENCIES;
    const byCurrency: Record<string, { in: number; out: number }> = Object.fromEntries(shown.map((c) => [c, { in: 0, out: 0 }]));
    for (const t of filtered) {
      const effect = balanceEffect(t);
      const row = byCurrency[t.currency];
      if (effect === "none" || !row) continue;
      row[effect] += Number(t.amount || 0);
    }
    return shown.map((c) => [c, byCurrency[c]] as const);
  }, [filtered, filters.currency]);

  // The balance only lines up with the net when the net covers every
  // transaction of the branches in view: the All tab, nothing searched.
  // Then balance = opening + net, and the opening (money the branch held
  // before its first recorded transaction) is what tells them apart.
  const fullHistory = tab === "all" && !search.trim();
  const balances = useMemo(() => {
    const inScope = branchId ? branches.filter((b) => b.id === branchId) : branches;
    return Object.fromEntries(CURRENCIES.map((c) => [
      c, inScope.reduce((sum, b) => sum + Number(b[BALANCE_FIELD[c as keyof typeof BALANCE_FIELD]] ?? 0), 0),
    ]));
  }, [branches, branchId]);
  // Someone who sees only some branches gets the balance for one branch at a
  // time, so both sides of the sum cover the same branches.
  const showBalances = fullHistory && branches.length > 0 && (canViewAll || Boolean(branchId));

  const scopeLabel = [
    branchId ? (branches.find((b) => b.id === branchId)?.name ?? "One branch") : "All branches",
    { all: "", pending: "pending", deposits: "deposits", transfers: "transfers", expenses: "payments out" }[tab],
    filters.currency ?? "",
  ].filter(Boolean).join(" · ");

  useEffect(() => { setPage(1); }, [tab, branchId, search, filters.currency]);
  const paged = paginateLocal(filtered, page, pageSize);

  const counts = useMemo(() => ({
    all: txns.length,
    pending: txns.filter(isPendingApproval).length,
    deposits: txns.filter((t) => t.transaction_type === "deposit").length,
    transfers: txns.filter((t) => t.transaction_type === "transfer_out" || t.transaction_type === "transfer_in").length,
    expenses: txns.filter((t) => t.transaction_type === "expense" || t.transaction_type === "external_payment").length,
  }), [txns]);

  return (
    <div>
      <Link href="/branches" className="mb-3 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>

      <BranchTransactionTable
        toolbar={
          <>
          <ListCardHeader
            title="Branch transactions"
            subtitle="Deposits, transfers and payments across all branches."
            icon={<IconBuilding className="h-5 w-5" />}
          />
          <ListFilterBar
            embedded
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search type, branch, person or description…"
            activeFilterCount={countActiveFilters(filters)}
            onClear={clearFilters}
            defaultOpen={countActiveFilters(filters) > 0}
          >
            <FilterField label="Branch">
              <Select value={branchId} onChange={(e) => setFilters((s) => ({ ...s, branch: e.target.value }))}>
                <option value="">All</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </FilterField>
            <FilterField label="Currency">
              <Select value={filters.currency ?? ""} onChange={(e) => setFilters((s) => ({ ...s, currency: e.target.value }))}>
                <option value="">All</option>
                <option value="TZS">TZS</option>
                <option value="USD">USD</option>
                <option value="ZMW">ZMW</option>
              </Select>
            </FilterField>
          </ListFilterBar>
          {/* Above the tabs, as on Thosmamis: what moved for the rows in view,
              every currency, and — when the view covers the whole history —
              how it adds up to the balance: opening + in − out = balance. */}
          <div className="px-5 pt-4">
            <div className="overflow-x-auto rounded-xl border border-ink-200">
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="text-left text-xs text-ink-500">
                    <th className="px-4 pb-1.5 pt-3 font-medium">
                      <span title="Approved money that moved a branch balance. Pending and rejected rows, bank and cheque payments, and their reversals are left out.">
                        Money moved
                      </span>
                      <span className="font-normal text-ink-400"> · {scopeLabel}</span>
                    </th>
                    {showBalances && <th className="px-4 pb-1.5 pt-3 text-right font-medium" title="What the branches held before their first recorded transaction: balance − net.">Opening</th>}
                    <th className="px-4 pb-1.5 pt-3 text-right font-medium">In</th>
                    <th className="px-4 pb-1.5 pt-3 text-right font-medium">Out</th>
                    <th className="px-4 pb-1.5 pt-3 text-right font-medium">Net</th>
                    {showBalances && <th className="px-4 pb-1.5 pt-3 text-right font-medium">Balance now</th>}
                  </tr>
                </thead>
                <tbody>
                  {totals.map(([currency, t]) => {
                    const net = t.in - t.out;
                    const balance = balances[currency] ?? 0;
                    const opening = balance - net;
                    return (
                      <tr key={currency} className="border-t border-ink-100">
                        <td className="px-4 py-2 text-xs font-semibold text-ink-700">{currency}</td>
                        {showBalances && <td className="px-4 py-2 text-right text-ink-500">{signed(opening, currency).replace(/^\+/, "")}</td>}
                        <td className="px-4 py-2 text-right font-medium text-success-600">{signed(t.in, currency)}</td>
                        <td className="px-4 py-2 text-right font-medium text-error-600">{signed(-t.out, currency)}</td>
                        <td className={`px-4 py-2 text-right font-semibold ${net < 0 ? "text-error-600" : net > 0 ? "text-success-600" : "text-ink-900"}`}>{signed(net, currency)}</td>
                        {showBalances && <td className="px-4 py-2 text-right font-semibold text-ink-900">{signed(balance, currency).replace(/^\+/, "")}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="border-t border-ink-100 px-4 py-2 text-xs text-ink-400">
                {showBalances
                  ? "Opening + in − out = balance now. The opening is what the branches held before their first recorded transaction."
                  : "Net of the rows in this view only — open the All tab with no search to see it next to the balance."}
              </p>
            </div>
          </div>
          <ListTabRibbon
            items={[
              { key: "all", label: "All", count: counts.all },
              { key: "pending", label: "Pending approvals", count: counts.pending },
              { key: "deposits", label: "Deposits", count: counts.deposits },
              { key: "transfers", label: "Transfers", count: counts.transfers },
              { key: "expenses", label: "Payments out", count: counts.expenses },
            ]}
            value={tab}
            onChange={(k) => setTab(k as TabKey)}
          />
          </>
        }
        items={paged.pageItems}
        loading={loading}
        showBranchColumn
        onRefresh={load}
        emptyMessage="No transactions match your filters."
        footer={
          <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
        }
      />
    </div>
  );
}
