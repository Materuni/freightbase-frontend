"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { useList } from "@/lib/useList";
import { usePermissions } from "@/lib/permissions";
import { Card, Badge, Button, Select, SummaryItem } from "@/components/primitives";
import { DetailTabs } from "@/components/DetailTabs";
import { BranchTransactionModal } from "@/components/BranchTransactionModal";
import { BranchTransactionTable } from "@/components/branches/BranchTransactionTable";
import { EditBranchModal } from "@/components/branches/EditBranchModal";
import { countryLabel, formatBranchMoney, isPendingApproval, type Branch, type BranchTransaction } from "@/components/branches/types";
import { IconBuilding } from "@/components/icons";

export default function BranchDetail() {
  const { id } = useParams<{ id: string }>();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [modal, setModal] = useState<"deposit" | "transfer" | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const perm = usePermissions();
  const { items: accessible } = useList<{ id: string }>("/api/v1/branches/accessible/");
  const { items: txns, loading: txLoading, reload: reloadTxns } = useList<BranchTransaction>(`/api/v1/branches/${id}/transactions/`);

  const load = useCallback(() => {
    api.get(`/api/v1/branches/${id}/`).then((r) => setBranch(r.data)).catch(() => {});
    reloadTxns();
  }, [id, reloadTxns]);

  useEffect(() => { if (id) load(); }, [id, load]);

  if (!branch) return <div className="text-sm text-ink-400">Loading…</div>;

  const canRequest = perm.isOwnerOrAdmin || perm.isHOD || perm.isFinance || accessible.some((b) => b.id === id);
  const canEdit = perm.isOwnerOrHOD;
  const pending = txns.filter(isPendingApproval);
  const recent = txns.slice(0, 5);

  return (
    <div>
      <Link href="/branches" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Branches</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconBuilding className="h-3.5 w-3.5 text-brand-500" /> Branch
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{branch.name}</div>
            <div className="mt-1 text-sm text-ink-500">{branch.branch_code} · {countryLabel(branch.country)}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge value={branch.status} />
            {canEdit && <Button variant="ghost" onClick={() => setEditOpen(true)}>Edit</Button>}
            {canRequest && (
              <>
                <Button variant="ghost" onClick={() => setModal("deposit")}>+ Deposit</Button>
                <Button variant="ghost" onClick={() => setModal("transfer")}>+ Transfer</Button>
              </>
            )}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <SummaryItem label="TZS balance"><span className="text-lg font-bold">{formatBranchMoney(branch.balance_tzs, "TZS")}</span></SummaryItem>
          <SummaryItem label="USD balance"><span className="text-lg font-bold">{formatBranchMoney(branch.balance_usd, "USD")}</span></SummaryItem>
          <SummaryItem label="ZMW balance"><span className="text-lg font-bold">{formatBranchMoney(branch.balance_kwacha, "ZMW")}</span></SummaryItem>
        </div>
      </Card>

      {recent.length > 0 && (
        <Card className="mb-6 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink-900">Recent transactions</h3>
            <Link href={`/branches/transactions?branch=${id}`} className="text-xs font-semibold text-brand-600 hover:text-brand-700">View all →</Link>
          </div>
          <ul className="divide-y divide-ink-100 text-sm">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2">
                <span className="capitalize text-ink-700">{t.transaction_type.replace(/_/g, " ")} · {t.currency} {Number(t.amount).toLocaleString()}</span>
                <Badge value={t.current_status || t.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <DetailTabs
        defaultTab={pending.length > 0 && perm.isHeadOfFinance ? "pending" : "overview"}
        tabs={[
          { key: "overview", label: "Overview", content: <OverviewTab branch={branch} /> },
          {
            key: "pending",
            label: `Pending (${pending.length})`,
            hidden: !perm.isHeadOfFinance,
            content: (
              <BranchTransactionTable
                items={pending}
                loading={txLoading}
                onRefresh={load}
                emptyMessage="No transactions awaiting your approval."
              />
            ),
          },
          {
            key: "transactions",
            label: "Transactions",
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

      <EditBranchModal open={editOpen} onClose={() => setEditOpen(false)} branch={branch} onDone={load} />
    </div>
  );
}

function OverviewTab({ branch }: { branch: Branch }) {
  return (
    <Card className="p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SummaryItem label="Email">{branch.email || "—"}</SummaryItem>
        <SummaryItem label="Phone">{branch.phone || "—"}</SummaryItem>
        <SummaryItem label="Head office">{branch.is_head_office ? "Yes" : "No"}</SummaryItem>
        <SummaryItem label="Physical address">{branch.physical_address || "—"}</SummaryItem>
        <SummaryItem label="Country">{countryLabel(branch.country)}</SummaryItem>
        {branch.parent_branch && <SummaryItem label="Parent branch">{branch.parent_branch}</SummaryItem>}
      </div>
    </Card>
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
      items={items}
      loading={loading}
      exportCsv={exportCsv}
      exporting={exporting}
      onRefresh={onRefresh}
      emptyMessage="No transactions yet for this branch."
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
      .finally(() => setLoading(false));
  }, [branchId, currency]);

  const money = (v: string) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-ink-900">Daily closing balance</h3>
          {data && <p className="text-sm text-ink-500">Current: {money(data.current_balance)} {currency}</p>}
        </div>
        <Select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-32">
          <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
        </Select>
      </div>
      {loading && <p className="text-sm text-ink-400">Loading…</p>}
      {!loading && data && data.daily_closing_balances.length === 0 && (
        <p className="text-sm text-ink-400">No approved {currency} transactions yet.</p>
      )}
      {!loading && data && data.daily_closing_balances.length > 0 && (
        <div className="space-y-1.5">
          {data.daily_closing_balances.map((d) => (
            <div key={d.date} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2 text-sm">
              <span className="text-ink-500">{d.date}</span>
              <span className="font-medium text-ink-800">{money(d.closing_balance)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
