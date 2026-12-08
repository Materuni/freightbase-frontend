"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Checkbox, Select, Field, TextArea } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { currentPeriod, errText, money, MONTHS } from "@/components/finance/formatters";
import type { EomEmployee, EomPayload, TeamMemberOption } from "@/components/finance/types";

export default function ProjectedEomPage() {
  const canGenerate = usePermissions((s) => s.isFinance);
  const period = currentPeriod();
  const [month, setMonth] = useState(period.month);
  const [year, setYear] = useState(period.year);
  const [data, setData] = useState<EomPayload | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<EomEmployee | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [notes, setNotes] = useState("Approved from physically signed EOM projection");
  const [approver, setApprover] = useState("");
  const [team, setTeam] = useState<TeamMemberOption[]>([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setError(null);
    api.get(`/api/v1/salaries/projected-eom/?month=${month}&year=${year}`)
      .then((r) => { setData(r.data); setSelected(new Set()); })
      .catch((e) => setError(errText(e, "Could not load projection.")));
  };
  useEffect(() => { load(); }, [month, year]);
  useEffect(() => {
    api.get("/api/v1/auth/team/").then((r) => setTeam(apiList(r.data))).catch(() => setTeam([]));
  }, []);

  const rows = useMemo(() => {
    const list = data?.employees || [];
    if (!search) return list;
    const q = search.toLowerCase();
    return list.filter((r) => r.employee.full_name.toLowerCase().includes(q) || r.employee.email.toLowerCase().includes(q));
  }, [data, search]);

  const selectedRows = rows.filter((r) => selected.has(r.employee.id));
  const summarySource = selectedRows.length ? selectedRows : rows;
  const selectedNet = summarySource.reduce((acc, r) => acc + Number(r.net_salary), 0);
  const currency = data?.summary.currency || "TZS";
  const years = Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() - 2 + i));

  async function openPdf() {
    const params = new URLSearchParams({ month, year });
    selectedRows.forEach((r) => params.append("employee_ids", r.employee.id));
    try {
      const r = await api.get(`/api/v1/salaries/projected-eom/preview/?${params}`, { responseType: "blob" });
      if (r.data?.type && String(r.data.type).includes("json")) {
        const parsed = JSON.parse(await r.data.text());
        setError(parsed.detail || "PDF unavailable.");
        return;
      }
      const blob = r.data as Blob;
      if (blob.type.split(";")[0].toLowerCase() !== "application/pdf" || await blob.slice(0, 5).text() !== "%PDF-") {
        throw new Error("Invalid PDF response");
      }
      const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setError(errText(e, "PDF preview failed.")); }
  }

  async function generate() {
    setBusy(true); setError(null);
    try {
      await api.post("/api/v1/salaries/generate-from-projected/", {
        month: Number(month), year: Number(year),
        employee_ids: (selectedRows.length ? selectedRows : rows).map((r) => r.employee.id),
        approved_by_user_id: approver || undefined,
        approval_notes: notes,
      });
      setGenerateOpen(false);
      load();
    } catch (e) { setError(errText(e, "Generate failed.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <Link href="/finance/salaries" className="text-sm font-semibold text-brand-600">← Salaries</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Projected end of month</h1>
          <p className="text-sm text-ink-500">Preview deductions, get a sign-off PDF, then generate the salary batch.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={openPdf}>Preview PDF</Button>
          {canGenerate && <Button onClick={() => setGenerateOpen(true)} disabled={!rows.length}>Generate salaries</Button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Select label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>
          {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Select>
        <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Search</span>
          <Field value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
        </label>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
        <div><div className="text-xs text-ink-400">Employees</div><div className="text-lg font-semibold">{selectedRows.length || data?.summary.total_employees || 0}</div></div>
        <div><div className="text-xs text-ink-400">Net ({selectedRows.length ? "selected" : "all"})</div><div className="text-lg font-semibold">{money(selectedNet || data?.summary.total_net_salary, currency)}</div></div>
        <div><div className="text-xs text-ink-400">Deductions</div><div className="text-lg font-semibold">{money(data?.summary.total_deductions, currency)}</div></div>
        <div><div className="text-xs text-ink-400">Currency</div><div className="text-lg font-semibold">{currency}</div></div>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3"><Checkbox
                aria-label="Select all employees"
                checked={rows.length > 0 && rows.every((r) => selected.has(r.employee.id))}
                indeterminate={selected.size > 0 && !rows.every((r) => selected.has(r.employee.id))}
                onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.employee.id)) : new Set())}
              /></th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Base</th>
              <th className="px-4 py-3">Deductions</th>
              <th className="px-4 py-3">Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.employee.id} className="border-t border-ink-100">
                <td className="px-4 py-3">
                  <Checkbox checked={selected.has(row.employee.id)} aria-label={`Select ${row.employee.full_name}`} onChange={() => {
                    setSelected((prev) => { const n = new Set(prev); n.has(row.employee.id) ? n.delete(row.employee.id) : n.add(row.employee.id); return n; });
                  }} />
                </td>
                <td className="px-4 py-3">
                  <button type="button" className="font-medium text-brand-700" onClick={() => setDetail(row)}>{row.employee.full_name}</button>
                  <div className="text-xs text-ink-400">{row.employee.department || "Unassigned"}</div>
                </td>
                <td className="px-4 py-3 capitalize">{row.employee.payment_method}{row.employee.account_number ? ` · ${row.employee.account_number}` : ""}</td>
                <td className="px-4 py-3">{money(row.base_salary, row.currency)}</td>
                <td className="px-4 py-3">{money(row.deductions, row.currency)}</td>
                <td className="px-4 py-3 font-semibold">{money(row.net_salary, row.currency)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-400">No employees to project. Add payroll profiles first.</td></tr>}
          </tbody>
        </table>
      </Card>

      {detail && (
        <Card className="p-4">
          <div className="flex justify-between">
            <h2 className="font-semibold">{detail.employee.full_name}</h2>
            <button type="button" className="text-sm text-ink-500" onClick={() => setDetail(null)}>Close</button>
          </div>
          <p className="mt-2 text-sm text-ink-500">Loan deductions {detail.loan_deductions.length ? "" : "— none"}</p>
          {detail.loan_deductions.map((l) => (
            <div key={l.loan_id} className="mt-1 text-sm">{money(l.deduction_amount, l.currency)} of remaining {money(l.remaining_balance, l.currency)}</div>
          ))}
        </Card>
      )}

      <ConfirmModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        onConfirm={generate}
        title="Generate salaries"
        subtitle={`${(selectedRows.length || rows.length)} employees for ${MONTHS.find((m) => m.value === month)?.label} ${year}`}
        confirmLabel="Generate"
        loading={busy}
      >
        <div className="mb-3">
          <Select label="Attributed approver" value={approver} onChange={(e) => setApprover(e.target.value)}>
            <option value="">Me (the person generating)</option>
            {team.filter((m) => m.user_id).map((m) => (
              <option key={m.user_id} value={m.user_id!}>{m.display_name || m.email}</option>
            ))}
          </Select>
        </div>
        <label className="block text-sm">
          Approval notes
          <TextArea placeholder="Add a note for the approver (optional)" className="mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </label>
      </ConfirmModal>
    </div>
  );
}
