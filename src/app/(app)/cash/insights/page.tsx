"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, SummaryItem } from "@/components/primitives";
import { Donut } from "@/components/charts";
import { IconCash } from "@/components/icons";

interface Stats {
  overall: { total_requests: number; total_amount: string | number | null };
  by_payment_status: { payment_status: string; count: number; total_amount: string }[];
  by_approval_status: { approval_status: string; count: number; total_amount: string }[];
  by_classification: { office: number; file: number; transportation: number; iou: number };
  by_user: { requested_by__email: string; count: number; total_amount: string }[];
}

export default function CashInsights() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get("/api/v1/cash-requests/stats/")
      .then((r) => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const classificationDonut = stats ? [
    { label: "Office", value: stats.by_classification.office },
    { label: "File", value: stats.by_classification.file },
    { label: "Trip", value: stats.by_classification.transportation },
    { label: "IOU", value: stats.by_classification.iou },
  ].filter((d) => d.value > 0) : [];

  return (
    <div>
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>
      <div className="mt-2 mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconCash /></span> Cash insights
          </h1>
          <p className="text-sm text-ink-500">Aggregated stats from your workspace cash requests.</p>
        </div>
        <button onClick={load} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Refresh</button>
      </div>

      {loading && <p className="text-sm text-ink-400">Loading stats…</p>}

      {stats && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="p-5">
              <SummaryItem label="Total requests">{stats.overall.total_requests}</SummaryItem>
            </Card>
            <Card className="p-5">
              <SummaryItem label="Total requested">
                TZS {Number(stats.overall.total_amount ?? 0).toLocaleString()}
              </SummaryItem>
            </Card>
            <Card className="p-5 sm:col-span-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-400 mb-2">By classification</div>
              {classificationDonut.length > 0 ? (
                <Donut data={classificationDonut} size={120} centerLabel="requests" />
              ) : (
                <p className="text-sm text-ink-400">No data yet.</p>
              )}
            </Card>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-4 font-bold text-ink-900">By approval status</h3>
              <Donut
                data={stats.by_approval_status.map((r) => ({ label: r.approval_status, value: r.count }))}
                centerLabel="requests"
              />
            </Card>
            <Card className="p-5">
              <h3 className="mb-4 font-bold text-ink-900">By payment status</h3>
              <Donut
                data={stats.by_payment_status.map((r) => ({ label: r.payment_status, value: r.count }))}
                centerLabel="requests"
              />
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-ink-100 p-4 font-bold text-ink-900">Top requesters</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase text-ink-500">
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Requests</th>
                  <th className="px-5 py-3">Total requested</th>
                </tr>
              </thead>
              <tbody>
                {stats.by_user.map((u) => (
                  <tr key={u.requested_by__email} className="border-b border-ink-100">
                    <td className="px-5 py-3 font-medium">{u.requested_by__email}</td>
                    <td className="px-5 py-3">{u.count}</td>
                    <td className="px-5 py-3">{Number(u.total_amount).toLocaleString()}</td>
                  </tr>
                ))}
                {stats.by_user.length === 0 && (
                  <tr><td colSpan={3} className="px-5 py-8 text-center text-ink-400">No requests yet.</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
