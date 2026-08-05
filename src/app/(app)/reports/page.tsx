"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Badge, Select } from "@/components/primitives";
import { IconReport } from "@/components/icons";

interface ReportType { id: string; name: string }
interface ReportJob {
  id: string; report_type: string; report_name: string; status: string;
  file_url: string | null; row_count: number; requested_by_username: string;
  error_message: string; created_at: string;
}

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function Reports() {
  const [types, setTypes] = useState<ReportType[]>([]);
  const [jobs, setJobs] = useState<ReportJob[]>([]);
  const [selected, setSelected] = useState("");
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get("/api/v1/reports/").then((r) => setJobs(r.data.results ?? r.data)).catch(() => {});
  useEffect(() => {
    load();
    api.get("/api/v1/report-types/").then((r) => {
      setTypes(r.data);
      if (r.data.length) setSelected((s) => s || r.data[0].id);
    }).catch(() => {});
  }, []);

  async function generate() {
    if (!selected) return;
    setGenerating(true); setErr(null);
    try {
      await api.post("/api/v1/reports/", { report_type: selected });
      load();
    } catch (e: any) {
      setErr(e.response?.data?.report_type?.[0] ?? e.response?.data?.detail ?? "Couldn't generate report.");
    } finally { setGenerating(false); }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconReport /></span> Reports</h1>
        <p className="text-sm text-ink-500">Export any part of your workspace to CSV.</p>
      </div>

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Report" value={selected} onChange={(e) => setSelected(e.target.value)} className="min-w-[16rem]">
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Button onClick={generate} disabled={generating || !selected}>{generating ? "Generating…" : "Generate report"}</Button>
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th className="px-5 py-3">Report</th>
                <th className="px-5 py-3">Requested by</th>
                <th className="px-5 py-3">Rows</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">When</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-400">No reports generated yet.</td></tr>
              )}
              {jobs.map((j) => (
                <tr key={j.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-5 py-3.5 font-medium text-ink-800">{j.report_name}</td>
                  <td className="px-5 py-3.5 text-ink-700">{j.requested_by_username}</td>
                  <td className="px-5 py-3.5 text-ink-700">{j.row_count}</td>
                  <td className="px-5 py-3.5">
                    <Badge value={j.status} />
                    {j.status === "failed" && j.error_message && (
                      <div className="mt-1 max-w-xs truncate text-xs text-red-500" title={j.error_message}>{j.error_message}</div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-ink-500">{timeAgo(j.created_at)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {j.file_url && (
                      <a href={j.file_url} target="_blank" rel="noreferrer"
                        className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                        Download
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
