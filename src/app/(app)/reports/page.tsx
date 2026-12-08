"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { downloadFile, fetchFileText } from "@/lib/download";
import { Button, Card, Badge, Select } from "@/components/primitives";
import { IconReport } from "@/components/icons";
import { DateRangeSelector } from "@/components/form/DateRangeSelector";

interface StatusOption { value: string; label: string }
interface ReportType { id: string; name: string; has_date_filter?: boolean; status_options?: StatusOption[] }
interface ReportJob {
  id: string; report_type: string; report_name: string; status: string;
  file_url: string | null; row_count: number; requested_by_email: string;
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

/** Minimal CSV parser respecting quoted fields — enough for the reports
 * this app generates (csv.writer only quotes when a field needs it). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (field !== "" || row.length) { row.push(field); rows.push(row); row = []; field = ""; }
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

export default function Reports() {
  const [types, setTypes] = useState<ReportType[]>([]);
  const [jobs, setJobs] = useState<ReportJob[]>([]);
  const [selected, setSelected] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [status, setStatus] = useState("");
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => api.get("/api/v1/reports/").then((r) => setJobs(apiList(r.data))).catch(() => setJobs([]));
  useEffect(() => {
    load();
    api.get("/api/v1/report-types/").then((r) => {
      const reportTypes = apiList<ReportType>(r.data);
      setTypes(reportTypes);
      if (reportTypes.length) setSelected((s) => s || reportTypes[0].id);
    }).catch(() => setTypes([]));
  }, []);

  const selectedType = useMemo(() => types.find((t) => t.id === selected), [types, selected]);
  useEffect(() => { setStatus(""); }, [selected]);

  async function generate() {
    if (!selected) return;
    setGenerating(true); setErr(null);
    const filters_json: Record<string, string> = {};
    if (dateFrom) filters_json.date_from = dateFrom;
    if (dateTo) filters_json.date_to = dateTo;
    if (status) filters_json.status = status;
    try {
      await api.post("/api/v1/reports/", { report_type: selected, filters_json });
      load();
    } catch (e: any) {
      setErr(e.response?.data?.report_type?.[0] ?? e.response?.data?.detail ?? "Couldn't generate report.");
    } finally { setGenerating(false); }
  }

  async function download(j: ReportJob) {
    setBusyId(j.id); setErr(null);
    try { await downloadFile(`/api/v1/reports/${j.id}/download/`, `${j.report_type.replace(".", "_")}.csv`); }
    catch { setErr("Couldn't download that report."); }
    finally { setBusyId(null); }
  }

  async function printReport(j: ReportJob) {
    setBusyId(j.id); setErr(null);
    try {
      const text = await fetchFileText(`/api/v1/reports/${j.id}/download/`);
      const [header, ...rows] = parseCsv(text).filter((r) => r.length > 1 || r[0] !== "");
      const win = window.open("", "_blank");
      if (!win) { setErr("Allow pop-ups to print a report."); return; }
      win.opener = null;
      const doc = win.document;
      doc.title = j.report_name;
      const style = doc.createElement("style");
      style.textContent = `
        body{font-family:sans-serif;padding:24px;color:#111}
        h1{font-size:18px;margin-bottom:4px} p{color:#666;font-size:12px;margin-top:0}
        table{width:100%;border-collapse:collapse;margin-top:16px}
        th,td{border:1px solid #ddd;padding:6px 10px;text-align:left;font-size:12px}
        th{background:#eff3f3}
      `;
      doc.head.append(style);
      const title = doc.createElement("h1");
      title.textContent = j.report_name;
      const summary = doc.createElement("p");
      summary.textContent = `Generated ${new Date(j.created_at).toLocaleString()} · ${j.row_count} rows`;
      const table = doc.createElement("table");
      const heading = table.createTHead().insertRow();
      for (const value of header) {
        const cell = doc.createElement("th");
        cell.textContent = value;
        heading.append(cell);
      }
      const body = table.createTBody();
      for (const values of rows) {
        const row = body.insertRow();
        for (const value of values) row.insertCell().textContent = value;
      }
      doc.body.replaceChildren(title, summary, table);
      win.focus();
      win.print();
    } catch { setErr("Couldn't prepare that report for printing."); }
    finally { setBusyId(null); }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconReport /></span> Reports</h1>
        <p className="text-sm text-ink-500">Export any part of your workspace to CSV, or print it directly.</p>
      </div>

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Report" value={selected} onChange={(e) => setSelected(e.target.value)} className="min-w-[16rem]">
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          {selectedType?.has_date_filter && (
            <DateRangeSelector
              label="Date range"
              start={dateFrom}
              end={dateTo}
              onChange={({ start, end }) => {
                setDateFrom(start);
                setDateTo(end);
              }}
              className="min-w-[16rem]"
            />
          )}
          {!!selectedType?.status_options?.length && (
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              {selectedType.status_options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          )}
          <Button onClick={generate} disabled={generating || !selected}>{generating ? "Generating…" : "Generate report"}</Button>
        </div>
        {err && <p className="mt-3 text-sm text-error-600">{err}</p>}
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
                  <td className="px-5 py-3.5 text-ink-700">{j.requested_by_email}</td>
                  <td className="px-5 py-3.5 text-ink-700">{j.row_count}</td>
                  <td className="px-5 py-3.5">
                    <Badge value={j.status} />
                    {j.status === "failed" && j.error_message && (
                      <div className="mt-1 max-w-xs truncate text-xs text-error-500" title={j.error_message}>{j.error_message}</div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-ink-500">{timeAgo(j.created_at)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {j.status === "completed" && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => printReport(j)} disabled={busyId === j.id}
                          className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-200 disabled:opacity-60">
                          Print
                        </button>
                        <button onClick={() => download(j)} disabled={busyId === j.id}
                          className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-60">
                          {busyId === j.id ? "…" : "Download"}
                        </button>
                      </div>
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
