"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { useList } from "@/lib/useList";
import { usePermissions } from "@/lib/permissions";
import { Card, Select, PageLoader } from "@/components/primitives";
import { DetailTabs } from "@/components/DetailTabs";
import { ActionsMenu } from "@/components/DetailActions";
import { BranchTransactionModal } from "@/components/BranchTransactionModal";
import { BranchAdjustmentModal } from "@/components/branches/BranchAdjustmentModal";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { EditBranchModal } from "@/components/branches/EditBranchModal";
import {
  countryLabel, formatBranchMoney, formatDay, isPendingApproval, type Branch, type BranchTransaction,
} from "@/components/branches/types";
import { IconArrowRight, IconBuilding, IconCash, IconPlus } from "@/components/icons";
import type { DetailActionItem } from "@/lib/detailActions";

const CURRENCIES = [
  { code: "TZS", name: "Tanzanian shillings", field: "balance_tzs" },
  { code: "USD", name: "US dollars", field: "balance_usd" },
  { code: "ZMW", name: "Zambian kwacha", field: "balance_kwacha" },
] as const;

export default function BranchDetail() {
  const { id } = useParams<{ id: string }>();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [modal, setModal] = useState<"deposit" | "transfer" | null>(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const perm = usePermissions();
  const { items: accessible } = useList<{ id: string }>("/api/v1/branches/accessible/");
  const { items: txns, loading: txLoading, reload: reloadTxns } = useList<BranchTransaction>(`/api/v1/branches/${id}/transactions/`);

  const load = useCallback(() => {
    api.get(`/api/v1/branches/${id}/`).then((r) => setBranch(r.data)).catch(() => setNotFound(true));
    reloadTxns();
  }, [id, reloadTxns]);

  useEffect(() => { if (id) load(); }, [id, load]);

  const pending = useMemo(() => txns.filter(isPendingApproval), [txns]);

  if (notFound) {
    return (
      <div>
        <Link href="/branches" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>
        <p className="mt-6 text-sm text-ink-500">This branch could not be found.</p>
      </div>
    );
  }
  if (!branch) return <PageLoader />;

  const canRequest = perm.isOwnerOrAdmin || perm.isHOD || perm.isFinance || accessible.some((b) => b.id === id);
  const canEdit = perm.isOwnerOrHOD;
  const actions: DetailActionItem[] = [
    ...(canRequest ? [
      { id: "deposit", label: "Add deposit", icon: <IconPlus />, onClick: () => setModal("deposit") },
      { id: "transfer", label: "Transfer to branch", icon: <IconArrowRight />, onClick: () => setModal("transfer") },
    ] : []),
    // Head of Finance, or a cashier authorized on this branch (same rule as the API).
    ...(perm.isHeadOfFinance || (perm.isFinance && accessible.some((b) => b.id === id)) ? [
      { id: "adjust", label: "Adjust balance", icon: <IconCash />, onClick: () => setAdjustOpen(true) },
    ] : []),
    ...(canEdit ? [{ id: "edit", label: "Edit branch", icon: <IconBuilding />, onClick: () => setEditOpen(true) }] : []),
  ];
  const isActive = branch.status === "active";

  return (
    <div>
      <Link href="/branches" className="mb-3 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>

      {/* Header: name, code and where it stands; the actions on the right. */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600" aria-hidden>
            <IconBuilding className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold text-ink-900">{branch.name}</h1>
              <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold tracking-wide text-ink-600">{branch.branch_code}</span>
            </div>
            <p className="text-sm text-ink-500">
              <span className={isActive ? "text-success-700" : "text-error-600"}>{isActive ? "Active" : "Inactive"}</span>
              {" · "}{countryLabel(branch.country)}
              {branch.is_head_office && " · Head office"}
            </p>
          </div>
        </div>
        <ActionsMenu items={actions} />
      </div>

      {/* Balances: the figure first, one card per currency. */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {CURRENCIES.map((c) => {
          const value = Number(branch[c.field] ?? 0);
          return (
            <Card key={c.code} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-500">{c.name}</span>
                <span className="text-ink-300" aria-hidden><IconCash className="h-4 w-4" /></span>
              </div>
              <div className={`mt-2 text-2xl font-bold tabular-nums ${value < 0 ? "text-error-600" : "text-ink-900"}`}>
                {formatBranchMoney(value, c.code)}
              </div>
            </Card>
          );
        })}
      </div>

      {/* About the branch. */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InfoCard title="Branch">
          <InfoRow label="Code">{branch.branch_code}</InfoRow>
          <InfoRow label="Country">{countryLabel(branch.country)}</InfoRow>
          <InfoRow label="Head office">{branch.is_head_office ? "Yes" : "No"}</InfoRow>
          <InfoRow label="Part of">
            {branch.parent_branch && branch.parent_branch_name
              ? <Link href={`/branches/${branch.parent_branch}`} className="text-brand-600 hover:text-brand-700">{branch.parent_branch_name}</Link>
              : "—"}
          </InfoRow>
        </InfoCard>
        <InfoCard title="Contact">
          <InfoRow label="Email">{branch.email ? <a href={`mailto:${branch.email}`} className="text-brand-600 hover:text-brand-700">{branch.email}</a> : "—"}</InfoRow>
          <InfoRow label="Phone">{branch.phone ? <a href={`tel:${branch.phone}`} className="text-brand-600 hover:text-brand-700">{branch.phone}</a> : "—"}</InfoRow>
          <InfoRow label="Address">{branch.physical_address || "—"}</InfoRow>
        </InfoCard>
        <InfoCard title="People">
          <InfoRow label="Manager">{branch.manager_name || "No manager assigned"}</InfoRow>
          <InfoRow label="Authorized users">{plural(branch.authorized_users_count ?? 0, "person", "people")}</InfoRow>
          <InfoRow label="Sub-branches">{plural(branch.sub_branches_count ?? 0, "active branch", "active branches")}</InfoRow>
        </InfoCard>
      </div>

      <DetailTabs
        defaultTab={pending.length > 0 && perm.isHeadOfFinance ? "pending" : "transactions"}
        tabs={[
          {
            key: "pending",
            label: `Awaiting approval (${pending.length})`,
            hidden: !perm.isHeadOfFinance,
            content: (
              <BranchTransactionTable
                title="Awaiting your approval"
                items={pending}
                loading={txLoading}
                onRefresh={load}
                emptyMessage="Nothing is waiting for your approval."
              />
            ),
          },
          {
            key: "transactions",
            label: "Recent transactions",
            content: <TransactionsTab branchId={id} items={txns} loading={txLoading} onRefresh={load} />,
          },
          { key: "daily-balance", label: "Daily balances", content: <DailyBalanceTab branchId={id} /> },
        ]}
      />

      {modal && (
        <BranchTransactionModal
          type={modal}
          sourceBranchId={id}
          branch={branch}
          onClose={() => setModal(null)}
          onDone={() => { setModal(null); load(); }}
        />
      )}

      <BranchAdjustmentModal branch={branch} open={adjustOpen} onClose={() => setAdjustOpen(false)}
        onDone={() => { setAdjustOpen(false); load(); }} />

      <EditBranchModal open={editOpen} onClose={() => setEditOpen(false)} branch={branch} onDone={load} />
    </div>
  );
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold text-ink-900">{title}</h2>
      <dl className="space-y-2.5">{children}</dl>
    </Card>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink-800">{children}</dd>
    </div>
  );
}

function TransactionsTab({
  branchId, items, loading, onRefresh,
}: {
  branchId: string;
  items: BranchTransaction[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const [exporting, setExporting] = useState(false);
  async function exportCsv() {
    setExporting(true);
    try {
      await downloadFile(`/api/v1/branches/${branchId}/transactions/?format=csv`, `${branchId}-transactions.csv`);
    } finally { setExporting(false); }
  }
  return (
    <BranchTransactionTable
      title="Recent transactions"
      items={items}
      loading={loading}
      exportCsv={exportCsv}
      exporting={exporting}
      onRefresh={onRefresh}
      emptyMessage="No transactions yet for this branch."
      headerAction={
        <Link href={`/branches/transactions?branch=${branchId}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          View all →
        </Link>
      }
    />
  );
}

function DailyBalanceTab({ branchId }: { branchId: string }) {
  const [currency, setCurrency] = useState("TZS");
  const [data, setData] = useState<{ current_balance: string; daily_closing_balances: { date: string; closing_balance: string }[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/api/v1/branches/${branchId}/daily-balance/?currency=${currency}`)
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [branchId, currency]);

  // Newest first, each day with how much the balance moved since the day before.
  const days = useMemo(() => {
    const list = data?.daily_closing_balances ?? [];
    return list.map((d, i) => ({
      ...d,
      change: i === 0 ? null : Number(d.closing_balance) - Number(list[i - 1].closing_balance),
    })).reverse();
  }, [data]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Daily closing balance</h2>
          <p className="text-sm text-ink-500">
            {data ? <>Balance now <span className="font-semibold text-ink-800">{formatBranchMoney(data.current_balance, currency)}</span></> : "Closing balance at the end of each day"}
          </p>
        </div>
        <div className="w-32">
          <Select aria-label="Currency" dense value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
          </Select>
        </div>
      </div>
      <div className="max-h-[28rem] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0">
            <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3 text-right">Closing balance</th>
              <th className="px-5 py-3 text-right">Change on the day</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={3} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
            {!loading && days.length === 0 && (
              <tr><td colSpan={3} className="px-5 py-10 text-center text-ink-400">No approved {currency} transactions yet.</td></tr>
            )}
            {!loading && days.map((d) => (
              <tr key={d.date} className="border-b border-ink-100 last:border-0">
                <td className="whitespace-nowrap px-5 py-2.5 tabular-nums text-ink-600">{formatDay(d.date)}</td>
                <td className="whitespace-nowrap px-5 py-2.5 text-right font-semibold tabular-nums text-ink-900">{formatBranchMoney(d.closing_balance, currency)}</td>
                <td className={`whitespace-nowrap px-5 py-2.5 text-right tabular-nums ${d.change == null || d.change === 0 ? "text-ink-400" : d.change > 0 ? "text-success-700" : "text-error-600"}`}>
                  {d.change == null ? "—" : `${d.change > 0 ? "+" : d.change < 0 ? "−" : ""}${formatBranchMoney(Math.abs(d.change), currency).replace(`${currency} `, "")}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
