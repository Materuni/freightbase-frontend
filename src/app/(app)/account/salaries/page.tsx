"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Badge, Field, TextArea, Select, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ListTabRibbon } from "@/components/ListFiltersCollapse";
import { resolveMyUserId } from "@/components/finance/me";
import { errText, money } from "@/components/finance/formatters";
import type { Advance, Salary } from "@/components/finance/types";

type PayrollTab = "salaries" | "advances";

interface Estimate {
  deductions?: string;
  base_salary?: string;
  estimated_net?: string;
}

export default function AccountSalariesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = useAuth((s) => s.email);
  const tab = (searchParams.get("tab") === "advances" ? "advances" : "salaries") as PayrollTab;

  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [advances, setAdvances] = useState<Advance[]>([]);
  const [loadingSalaries, setLoadingSalaries] = useState(true);
  const [loadingAdvances, setLoadingAdvances] = useState(true);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", currency: "TZS", request_date: "", description: "" });
  const [busy, setBusy] = useState(false);

  const loadSalaries = () =>
    api.get("/api/v1/salaries/mine/")
      .then((r) => setSalaries(r.data.results ?? r.data))
      .catch((e) => setError(errText(e, "Could not load salaries.")))
      .finally(() => setLoadingSalaries(false));

  const loadAdvances = async () => {
    try {
      const me = await resolveMyUserId(email);
      const r = await api.get("/api/v1/advance-salary-requests/");
      const all: Advance[] = r.data.results ?? r.data;
      setAdvances(me ? all.filter((row) => row.employee === me) : []);
    } catch (e) {
      setError(errText(e, "Could not load advances."));
    } finally {
      setLoadingAdvances(false);
    }
  };

  useEffect(() => {
    loadSalaries();
    loadAdvances();
    api.get("/api/v1/salaries/my-deduction-estimate/")
      .then((r) => setEstimate(r.data))
      .catch(() => setEstimate(null));
  }, [email]);

  function setTab(next: PayrollTab) {
    router.replace(next === "advances" ? "/account/salaries?tab=advances" : "/account/salaries");
  }

  async function createAdvance() {
    setBusy(true); setError(null);
    try {
      const employee = await resolveMyUserId(email);
      if (!employee) { setError("Could not resolve your employee record."); return; }
      await api.post("/api/v1/advance-salary-requests/", { ...form, employee });
      setAdvanceOpen(false);
      setForm({ amount: "", currency: "TZS", request_date: "", description: "" });
      await loadAdvances();
      setTab("advances");
    } catch (e) { setError(errText(e, "Could not request advance.")); }
    finally { setBusy(false); }
  }

  const tabs = [
    { key: "salaries", label: "Pay history", count: salaries.length },
    { key: "advances", label: "Advances", count: advances.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/account" className="text-sm font-semibold text-brand-600">← Account</Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Salaries</h1>
          <p className="text-sm text-ink-500">Your payroll history and salary advance requests.</p>
        </div>
        <Button type="button" onClick={() => setAdvanceOpen(true)}>Request advance</Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {tab === "salaries" && (
        <Card className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
          <div>
            <div className="text-xs text-ink-400">Estimated deductions</div>
            <div className="text-lg font-semibold">{estimate?.deductions != null ? money(estimate.deductions) : "—"}</div>
          </div>
          <div>
            <div className="text-xs text-ink-400">Base (from profile)</div>
            <div className="text-lg font-semibold">{estimate?.base_salary != null ? money(estimate.base_salary) : "—"}</div>
          </div>
          <div>
            <div className="text-xs text-ink-400">Estimated net</div>
            <div className="text-lg font-semibold">{estimate?.estimated_net != null ? money(estimate.estimated_net) : "—"}</div>
          </div>
        </Card>
      )}

      <Card className="overflow-x-auto p-0">
        <ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as PayrollTab)} />

        {tab === "salaries" ? (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Net</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loadingSalaries && <TableSkeletonRows columns={5} />}
              {!loadingSalaries && salaries.map((row) => (
                <tr key={row.id} className="border-t border-ink-100">
                  <td className="px-4 py-3">{row.month_display} {row.year}</td>
                  <td className="px-4 py-3">{money(row.total_amount, row.currency)}</td>
                  <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                  <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/finance/salaries/${row.id}`} className="text-xs font-semibold text-brand-600">View</Link>
                  </td>
                </tr>
              ))}
              {!loadingSalaries && salaries.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-400">No salary records yet.</td></tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Deducted</th>
              </tr>
            </thead>
            <tbody>
              {loadingAdvances && <TableSkeletonRows columns={5} />}
              {!loadingAdvances && advances.map((row) => (
                <tr key={row.id} className="border-t border-ink-100">
                  <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                  <td className="px-4 py-3">{row.request_date}</td>
                  <td className="px-4 py-3"><Badge value={row.approval_status} /></td>
                  <td className="px-4 py-3"><Badge value={row.payment_status} /></td>
                  <td className="px-4 py-3">{row.is_deducted ? "Yes" : "No"}</td>
                </tr>
              ))}
              {!loadingAdvances && advances.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center">
                    <p className="text-ink-400">You have no advances yet.</p>
                    <button type="button" onClick={() => setAdvanceOpen(true)} className="mt-2 text-sm font-semibold text-brand-600">
                      Request an advance →
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={advanceOpen} onClose={() => setAdvanceOpen(false)} title="Request advance">
        <div className="space-y-3">
          <Field label="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            <option>TZS</option><option>USD</option><option>ZMW</option>
          </Select>
          <Field label="Request date" type="date" value={form.request_date} onChange={(e) => setForm({ ...form, request_date: e.target.value })} />
          <TextArea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setAdvanceOpen(false)}>Cancel</Button>
          <Button loading={busy} onClick={createAdvance}>Submit</Button>
        </div>
      </Modal>
    </div>
  );
}
