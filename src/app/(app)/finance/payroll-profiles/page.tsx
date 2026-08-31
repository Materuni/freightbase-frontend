"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Field, Select, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { AmountInput } from "@/components/finance/AmountInput";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { errText, money } from "@/components/finance/formatters";
import { formatAmountForAPI, formatAmountForDisplay } from "@/lib/amountFormatting";
import type { Currency, PaymentMethod, PayrollProfile, TeamMemberOption } from "@/components/finance/types";

type Mode = "browse" | "bulk-update" | "bulk-create";

interface RosterRow {
  employee: string;
  employee_name: string;
  employee_email: string;
  profile_id: string | null;
  base_salary: string;
  currency: Currency;
  payment_method: PaymentMethod;
  account_number: string;
  original: string;
}

function fingerprint(row: Pick<RosterRow, "base_salary" | "currency" | "payment_method" | "account_number">) {
  return [formatAmountForAPI(row.base_salary) || "", row.currency, row.payment_method, row.account_number.trim()].join("|");
}

function asList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray((data as { results?: T[] }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}

const emptyForm = (): Omit<RosterRow, "employee" | "employee_name" | "employee_email" | "profile_id" | "original"> => ({
  base_salary: "", currency: "TZS", payment_method: "bank", account_number: "",
});

export default function PayrollProfilesPage() {
  const canEdit = usePermissions((s) => s.isHeadOfFinance || s.isOwnerOrAdmin);
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [mode, setMode] = useState<Mode>("browse");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fillCurrency, setFillCurrency] = useState<Currency>("TZS");
  const [fillMethod, setFillMethod] = useState<PaymentMethod>("bank");
  const [single, setSingle] = useState<(Partial<RosterRow> & { employee: string }) | null>(null);

  async function load() {
    const [teamRes, profileRes] = await Promise.all([
      api.get("/api/v1/auth/team/"),
      api.get("/api/v1/payroll-profiles/"),
    ]);
    const team = asList<TeamMemberOption & { status?: string }>(teamRes.data)
      .filter((m) => m.user_id && m.status !== "suspended");
    const profiles = asList<PayrollProfile>(profileRes.data);
    const byEmployee = new Map(profiles.map((p) => [p.employee, p]));
    const seen = new Set<string>();
    const next: RosterRow[] = [];
    for (const member of team) {
      const id = member.user_id as string;
      seen.add(id);
      const existing = byEmployee.get(id);
      const currency = (existing?.currency || "TZS") as Currency;
      const row: RosterRow = {
        employee: id,
        employee_name: existing?.employee_name || member.display_name || member.email,
        employee_email: existing?.employee_email || member.email,
        profile_id: existing?.id || null,
        base_salary: existing ? formatAmountForDisplay(existing.base_salary, currency) : "",
        currency,
        payment_method: (existing?.payment_method || "bank") as PaymentMethod,
        account_number: existing?.account_number || "",
        original: "",
      };
      row.original = fingerprint(row);
      next.push(row);
    }
    for (const existing of profiles) {
      if (seen.has(existing.employee)) continue;
      const row: RosterRow = {
        employee: existing.employee,
        employee_name: existing.employee_name,
        employee_email: existing.employee_email,
        profile_id: existing.id,
        base_salary: formatAmountForDisplay(existing.base_salary, existing.currency),
        currency: existing.currency,
        payment_method: existing.payment_method,
        account_number: existing.account_number || "",
        original: "",
      };
      row.original = fingerprint(row);
      next.push(row);
    }
    setRows(next);
  }

  useEffect(() => {
    load().catch((e) => setError(errText(e, "Could not load payroll profiles.")));
  }, []);

  const existing = useMemo(() => rows.filter((r) => r.profile_id), [rows]);
  const missing = useMemo(() => rows.filter((r) => !r.profile_id), [rows]);
  const source = mode === "bulk-create" ? missing : existing;

  const displayed = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter((r) => `${r.employee_name} ${r.employee_email}`.toLowerCase().includes(q));
  }, [source, search]);

  const dirty = source.filter((r) => fingerprint(r) !== r.original && formatAmountForAPI(r.base_salary));
  const editing = mode !== "browse";

  function patch(employee: string, updates: Partial<RosterRow>) {
    setRows((prev) => prev.map((row) => {
      if (row.employee !== employee) return row;
      const next = { ...row, ...updates };
      if (updates.currency && next.base_salary) {
        next.base_salary = formatAmountForDisplay(formatAmountForAPI(next.base_salary), updates.currency);
      }
      return next;
    }));
    setOk(null);
  }

  async function enterMode(next: Mode) {
    setError(null); setOk(null);
    if (next === "browse") await load();
    setMode(next);
  }

  async function saveDirty() {
    if (!dirty.length) {
      setError(mode === "bulk-create" ? "Enter a base salary on at least one staff member." : "No changes to save.");
      return;
    }
    setBusy(true); setError(null); setOk(null);
    try {
      const { data } = await api.post("/api/v1/payroll-profiles/bulk-upsert/", {
        profiles: dirty.map((row) => ({
          employee: row.employee,
          base_salary: formatAmountForAPI(row.base_salary),
          currency: row.currency,
          payment_method: row.payment_method,
          account_number: row.account_number,
        })),
      });
      setOk(`Saved ${data.created} new and ${data.updated} updated profile${data.created + data.updated === 1 ? "" : "s"}.`);
      await load();
      setMode("browse");
    } catch (e) { setError(errText(e, "Could not save profiles.")); }
    finally { setBusy(false); }
  }

  async function saveSingle() {
    if (!single) return;
    if (!single.employee || !formatAmountForAPI(single.base_salary || "")) {
      setError("Employee and base salary are required.");
      return;
    }
    setBusy(true); setError(null); setOk(null);
    try {
      await api.post("/api/v1/payroll-profiles/bulk-upsert/", {
        profiles: [{
          employee: single.employee,
          base_salary: formatAmountForAPI(single.base_salary || ""),
          currency: single.currency || "TZS",
          payment_method: single.payment_method || "bank",
          account_number: single.account_number || "",
        }],
      });
      setSingle(null);
      setOk("Profile saved.");
      await load();
    } catch (e) { setError(errText(e, "Could not save profile.")); }
    finally { setBusy(false); }
  }

  const cellSelect = "w-full rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-sm text-ink-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";
  const singleForm = single;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Payroll profiles</h1>
          <p className="text-sm text-ink-500">
            {mode === "bulk-update" && "Edit existing compensation in bulk, then save."}
            {mode === "bulk-create" && "Add profiles for staff who do not have one yet."}
            {mode === "browse" && "Base salary and bank details used by projected EOM and TXT export."}
          </p>
        </div>
        {canEdit && mode === "browse" && (
          <div className="flex flex-wrap gap-2">
            {missing.length > 0 && (
              <Button variant="ghost" onClick={() => enterMode("bulk-create")}>Bulk create ({missing.length})</Button>
            )}
            {existing.length > 0 && (
              <Button variant="subtle" onClick={() => enterMode("bulk-update")}>Bulk update</Button>
            )}
            <Button onClick={() => setSingle({ employee: "", ...emptyForm() })}>New profile</Button>
          </div>
        )}
        {canEdit && editing && (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => enterMode("browse")}>Cancel</Button>
            <Button loading={busy} onClick={saveDirty} disabled={!dirty.length}>
              Save {dirty.length ? `${dirty.length} ${mode === "bulk-create" ? "new" : "change"}${dirty.length === 1 ? "" : "s"}` : "changes"}
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-[12rem] flex-1">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Search</span>
          <input className={cellSelect} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
        </label>
        {editing && (
          <>
            <Select label="Currency" value={fillCurrency} onChange={(e) => setFillCurrency(e.target.value as Currency)}>
              <option>TZS</option><option>USD</option><option>ZMW</option>
            </Select>
            <Select label="Payment method" value={fillMethod} onChange={(e) => setFillMethod(e.target.value as PaymentMethod)}>
              <option value="bank">Bank</option>
              <option value="cash">Cash</option>
              <option value="mobile">Mobile</option>
              <option value="cheque">Cheque</option>
            </Select>
            <Button variant="ghost" type="button" onClick={() => {
              const ids = new Set(source.map((r) => r.employee));
              setRows((prev) => prev.map((row) => ids.has(row.employee) ? { ...row, currency: fillCurrency, payment_method: fillMethod } : row));
              setOk(null);
            }}>Apply to these rows</Button>
          </>
        )}
      </div>

      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      {ok && <p className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{ok}</p>}

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Base salary</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Account</th>
              {mode === "browse" && canEdit && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody>
            {displayed.map((row) => {
              const isDirty = fingerprint(row) !== row.original;
              return (
                <tr key={row.employee} className={`border-t border-ink-100 ${editing && isDirty ? "bg-brand-50/40" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{row.employee_name}</div>
                    <div className="text-xs text-ink-400">{row.employee_email}</div>
                  </td>
                  {editing ? (
                    <>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <AmountInput compact currency={row.currency} value={row.base_salary} onValueChange={(base_salary) => patch(row.employee, { base_salary })} />
                          <select className={`${cellSelect} w-20 shrink-0`} value={row.currency} onChange={(e) => patch(row.employee, { currency: e.target.value as Currency })}>
                            <option>TZS</option><option>USD</option><option>ZMW</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <select className={cellSelect} value={row.payment_method} onChange={(e) => patch(row.employee, { payment_method: e.target.value as PaymentMethod })}>
                          <option value="bank">Bank</option>
                          <option value="cash">Cash</option>
                          <option value="mobile">Mobile</option>
                          <option value="cheque">Cheque</option>
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input className={cellSelect} value={row.account_number} onChange={(e) => patch(row.employee, { account_number: e.target.value })} placeholder="Account number" />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3">{row.base_salary ? money(formatAmountForAPI(row.base_salary), row.currency) : "—"}</td>
                      <td className="px-4 py-3 capitalize">{row.payment_method}</td>
                      <td className="px-4 py-3">{row.account_number || "—"}</td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <RowActionButton onClick={() => setSingle({ ...row })}>Edit</RowActionButton>
                        </td>
                      )}
                    </>
                  )}
                </tr>
              );
            })}
            {displayed.length === 0 && (
              <tr>
                <td colSpan={mode === "browse" && canEdit ? 5 : 4} className="px-4 py-8 text-center text-ink-400">
                  {mode === "bulk-create" ? "Everyone on the team already has a profile." : "No payroll profiles yet. Use Bulk create or New profile to add them."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <Modal
        open={!!single}
        onClose={() => setSingle(null)}
        title={single?.profile_id ? "Edit profile" : "New profile"}
        subtitle="Used by projected EOM and bank TXT export."
      >
        {singleForm && (
          <div className="space-y-3">
            {singleForm.profile_id ? (
              <p className="text-sm text-ink-600">{singleForm.employee_name} · {singleForm.employee_email}</p>
            ) : (
              <EmployeeSelect
                value={singleForm.employee}
                excludeUserIds={existing.map((r) => r.employee)}
                onChange={(employee) => setSingle({ ...singleForm, employee })}
              />
            )}
            <AmountInput label="Base salary" currency={singleForm.currency || "TZS"} value={singleForm.base_salary || ""} onValueChange={(base_salary) => setSingle({ ...singleForm, base_salary })} />
            <Select label="Currency" value={singleForm.currency || "TZS"} onChange={(e) => {
              const currency = e.target.value as Currency;
              setSingle({
                ...singleForm,
                currency,
                base_salary: singleForm.base_salary ? formatAmountForDisplay(formatAmountForAPI(singleForm.base_salary), currency) : "",
              });
            }}>
              <option>TZS</option><option>USD</option><option>ZMW</option>
            </Select>
            <Select label="Payment method" value={singleForm.payment_method || "bank"} onChange={(e) => setSingle({ ...singleForm, payment_method: e.target.value as PaymentMethod })}>
              <option value="bank">Bank</option>
              <option value="cash">Cash</option>
              <option value="mobile">Mobile</option>
              <option value="cheque">Cheque</option>
            </Select>
            <Field label="Account number" placeholder="e.g. 0123456789" value={singleForm.account_number || ""} onChange={(e) => setSingle({ ...singleForm, account_number: e.target.value })} />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setSingle(null)}>Cancel</Button>
          <Button loading={busy} onClick={saveSingle}>Save</Button>
        </div>
      </Modal>
    </div>
  );
}
