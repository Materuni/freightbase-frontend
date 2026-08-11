"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { useList } from "@/lib/useList";
import { usePermissions } from "@/lib/permissions";
import { Card, Badge, Button, Select } from "@/components/primitives";
import { DetailTabs } from "@/components/DetailTabs";
import { BranchTransactionModal } from "@/components/BranchTransactionModal";
import { IconBuilding } from "@/components/icons";

interface Branch {
  id: string; name: string; branch_code: string; country: string; email: string; phone: string;
  physical_address: string; balance_tzs: string; balance_usd: string; balance_kwacha: string;
  is_head_office: boolean; parent_branch: string | null; manager: string | null; status: string;
}

interface Txn {
  id: string; branch: string; destination_branch: string | null; transaction_type: string;
  currency: string; amount: string; status: string; current_status: string; balance_before: string | null;
  balance_after: string | null; description: string; created_by: string | null; decided_by: string | null;
  created_at: string;
}

const money = (v: any) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function BranchDetail() {
  const { id } = useParams<{ id: string }>();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [modal, setModal] = useState<"deposit" | "transfer" | null>(null);
  const perm = usePermissions();
  const { items: accessible } = useList<{ id: string }>("/api/v1/branches/accessible/");

  const load = () => api.get(`/api/v1/branches/${id}/`).then((r) => setBranch(r.data)).catch(() => {});
  useEffect(() => { if (id) load(); }, [id]);

  if (!branch) return <div className="text-sm text-ink-400">Loading…</div>;

  // Matches backend can_request_branch_transaction() exactly: Owner/Admin/
  // HOD/Finance, or a staff member explicitly authorized on THIS branch
  // (not derivable from tenant-wide role alone — checked against the same
  // accessible-branches list the picker/list page use).
  const canRequest = perm.isOwnerOrAdmin || perm.isHOD || perm.isFinance || accessible.some((b) => b.id === id);

  return (
    <div>
      <Link href="/branches" className="text-sm font-semibold text-brand-600 hover:underline">← Branches</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconBuilding className="h-3.5 w-3.5 text-brand-500" /> Branch
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{branch.name}</div>
            <div className="mt-1 text-sm text-ink-500">{branch.branch_code} · {branch.country === "ZM" ? "Zambia" : "Tanzania"}</div>
          </div>
          <div className="flex items-center gap-2">
            <Badge value={branch.status} />
            {canRequest && (
              <>
                <Button variant="ghost" onClick={() => setModal("deposit")}>+ Deposit</Button>
                <Button variant="ghost" onClick={() => setModal("transfer")}>+ Transfer</Button>
              </>
            )}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">TZS balance</div><div className="text-lg font-bold text-ink-900">{money(branch.balance_tzs)}</div></div>
          <div><div className="text-xs text-ink-400">USD balance</div><div className="text-lg font-bold text-ink-900">{money(branch.balance_usd)}</div></div>
          <div><div className="text-xs text-ink-400">ZMW balance</div><div className="text-lg font-bold text-ink-900">{money(branch.balance_kwacha)}</div></div>
        </div>
      </Card>

      <DetailTabs
        tabs={[
          { key: "overview", label: "Overview", content: <OverviewTab branch={branch} /> },
          { key: "transactions", label: "Transactions", content: <TransactionsTab branchId={id} /> },
          { key: "daily-balance", label: "Daily Balances", content: <DailyBalanceTab branchId={id} /> },
        ]}
      />

      {modal && (
        <BranchTransactionModal
          type={modal}
          sourceBranchId={id}
          onClose={() => setModal(null)}
          onDone={() => { setModal(null); load(); }}
        />
      )}
    </div>
  );
}

function OverviewTab({ branch }: { branch: Branch }) {
  return (
    <Card className="p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div><div className="text-xs text-ink-400">Email</div><div className="text-sm font-medium text-ink-800">{branch.email || "—"}</div></div>
        <div><div className="text-xs text-ink-400">Phone</div><div className="text-sm font-medium text-ink-800">{branch.phone || "—"}</div></div>
        <div><div className="text-xs text-ink-400">Head office</div><div className="text-sm font-medium text-ink-800">{branch.is_head_office ? "Yes" : "No"}</div></div>
        <div><div className="text-xs text-ink-400">Physical address</div><div className="text-sm font-medium text-ink-800">{branch.physical_address || "—"}</div></div>
      </div>
    </Card>
  );
}

function TransactionsTab({ branchId }: { branchId: string }) {
  const { items, loading } = useList<Txn>(`/api/v1/branches/${branchId}/transactions/`);
  const [exporting, setExporting] = useState(false);

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadFile(`/api/v1/branches/${branchId}/transactions/?format=csv`, `${branchId}-transactions.csv`);
    } finally { setExporting(false); }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink-100 p-4">
        <h3 className="font-semibold text-ink-900">Transaction history</h3>
        <Button variant="ghost" onClick={exportCsv} disabled={exporting || items.length === 0}>
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
              <th className="px-5 py-3">Type</th><th className="px-5 py-3">Currency</th><th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th><th className="px-5 py-3">Balance after</th><th className="px-5 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
            {!loading && items.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No transactions yet for this branch.</td></tr>
            )}
            {items.map((t) => (
              <tr key={t.id} className="border-b border-ink-100 last:border-0">
                <td className="px-5 py-3 capitalize text-ink-700">{t.transaction_type.replace(/_/g, " ")}</td>
                <td className="px-5 py-3 text-ink-700">{t.currency}</td>
                <td className="px-5 py-3 font-medium text-ink-800">{money(t.amount)}</td>
                <td className="px-5 py-3"><Badge value={t.current_status} /></td>
                <td className="px-5 py-3 text-ink-700">{t.balance_after != null ? money(t.balance_after) : "—"}</td>
                <td className="px-5 py-3 text-ink-500">{new Date(t.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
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

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-ink-900">Daily closing balance</h3>
        <Select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-32">
          <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
        </Select>
      </div>
      {loading && <p className="text-sm text-ink-400">Loading…</p>}
      {!loading && data && data.daily_closing_balances.length === 0 && (
        <p className="text-sm text-ink-400">No approved {currency} transactions yet — nothing to chart.</p>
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
