"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Field, Select } from "@/components/primitives";

interface CashConfig {
  id: string;
  approval_levels: 1 | 2;
  first_level_approver_role: "owner" | "hod" | "finance";
  first_level_max_amount: string | null;
  second_level_approver_role: "owner" | "hod" | "finance";
  second_level_max_amount: string | null;
  head_of_finance_can_pay: boolean;
  default_currency: string;
}

interface JobTitle {
  id: string;
  name: string;
  department: string;
  department_name: string;
  can_process_payments: boolean;
}

const APPROVER_OPTIONS = [
  { value: "hod", label: "Any Head of Department" },
  { value: "finance", label: "Head of Finance only" },
  { value: "owner", label: "Owner only" },
];

function presetHint(c: Pick<CashConfig, "approval_levels" | "first_level_approver_role" | "second_level_approver_role">) {
  if (c.approval_levels === 1 && c.first_level_approver_role === "finance") {
    return "Single step: only Head of Finance approves (and can reverse an unpaid approval).";
  }
  if (c.approval_levels === 1 && c.first_level_approver_role === "hod") {
    return "Single step: any Head of Department can approve.";
  }
  if (c.approval_levels === 2 && c.first_level_approver_role === "hod" && c.second_level_approver_role === "finance") {
    return "Two levels: any Head of Department first, Head of Finance last. Only Finance can reject after full approval, and only configured payers can reverse a payment.";
  }
  if (c.approval_levels === 2 && c.first_level_approver_role === "hod" && c.second_level_approver_role === "hod") {
    return "Two steps, any Head of Department at both.";
  }
  return "Last-level approvers can reject an approved request before it is paid. After money has moved, cancel the payment first.";
}

export function CashSettingsForm() {
  const canEdit = usePermissions((s) => s.isOwnerOrHOD);
  const [form, setForm] = useState<CashConfig | null>(null);
  const [jobs, setJobs] = useState<JobTitle[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get("/api/v1/cash-config/"),
      api.get("/api/v1/job-categories/"),
    ]).then(([config, cats]) => {
      setForm(config.data);
      const raw = cats.data;
      setJobs(raw.results ?? raw);
    }).catch(() => setErr("Couldn't load cash settings."));
  }, []);

  const jobsByDepartment = useMemo(() => {
    const groups = new Map<string, JobTitle[]>();
    for (const job of jobs) {
      const key = job.department_name || "Other";
      const list = groups.get(key) || [];
      list.push(job);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [jobs]);

  function toggleJobPay(id: string) {
    setJobs((prev) => prev.map((j) => (
      j.id === id ? { ...j, can_process_payments: !j.can_process_payments } : j
    )));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setErr(null);
    setSaved(false);
    try {
      const { data } = await api.patch("/api/v1/cash-config/", {
        approval_levels: Number(form.approval_levels),
        first_level_approver_role: form.first_level_approver_role,
        first_level_max_amount: form.approval_levels === 2 && form.first_level_max_amount
          ? form.first_level_max_amount
          : null,
        second_level_approver_role: form.second_level_approver_role,
        head_of_finance_can_pay: form.head_of_finance_can_pay,
        default_currency: form.default_currency,
      });
      setForm(data);
      const updated = await Promise.all(jobs.map(async (job) => {
        const { data: row } = await api.patch(`/api/v1/job-categories/${job.id}/`, {
          can_process_payments: job.can_process_payments,
        });
        return row as JobTitle;
      }));
      setJobs(updated);
      setSaved(true);
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d?.detail === "string" ? d.detail : "Couldn't save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!form) {
    return <p className="text-sm text-ink-400">{err ?? "Loading settings…"}</p>;
  }

  return (
    <Card className="p-6">
      <form onSubmit={submit} className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Approval workflow</h2>
          <p className="mt-1 text-sm text-ink-500">
            Each workspace sets its own chain. Changing this does not rewrite requests that already exist.
          </p>
        </div>

        <Select
          label="Approval levels"
          value={String(form.approval_levels)}
          onChange={(e) => setForm({ ...form, approval_levels: Number(e.target.value) as 1 | 2 })}
          disabled={!canEdit}
        >
          <option value="1">Single level</option>
          <option value="2">Two levels</option>
        </Select>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Select
            label={form.approval_levels === 2 ? "First approval" : "Who approves"}
            value={form.first_level_approver_role}
            onChange={(e) => setForm({ ...form, first_level_approver_role: e.target.value as CashConfig["first_level_approver_role"] })}
            disabled={!canEdit}
          >
            {APPROVER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          {form.approval_levels === 2 && (
            <Select
              label="Second approval"
              value={form.second_level_approver_role}
              onChange={(e) => setForm({ ...form, second_level_approver_role: e.target.value as CashConfig["second_level_approver_role"] })}
              disabled={!canEdit}
            >
              {APPROVER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          )}
        </div>

        {form.approval_levels === 2 && (
          <Field
            label="First-level max amount (optional)"
            type="text"
            inputMode="decimal"
            value={form.first_level_max_amount ?? ""}
            onChange={(e) => setForm({ ...form, first_level_max_amount: e.target.value || null })}
            disabled={!canEdit}
            hint="Requests at or below this amount skip the second approver. Leave blank to always require both levels."
          />
        )}

        <p className="rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600">{presetHint(form)}</p>

        <div>
          <h2 className="text-lg font-semibold text-ink-900">Who can pay</h2>
          <p className="mt-1 text-sm text-ink-500">
            Head of Finance is on by default. Job titles with the pay flag (Cashier is seeded on) can disburse. Turn on Accountant here if that desk should also pay. Owner can still record bank payments.
          </p>
          <div className="mt-3 space-y-2">
            <label className="flex items-center gap-2 text-sm text-ink-800">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-ink-300 text-brand-600"
                checked={form.head_of_finance_can_pay}
                onChange={(e) => setForm({ ...form, head_of_finance_can_pay: e.target.checked })}
                disabled={!canEdit}
              />
              Head of Finance
            </label>
          </div>
          {jobsByDepartment.length > 0 && (
            <div className="mt-4 space-y-3">
              {jobsByDepartment.map(([deptName, deptJobs]) => (
                <div key={deptName}>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{deptName}</p>
                  <div className="mt-1 space-y-2">
                    {deptJobs.map((job) => (
                      <label key={job.id} className="flex items-center gap-2 text-sm text-ink-800">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-ink-300 text-brand-600"
                          checked={job.can_process_payments}
                          onChange={() => toggleJobPay(job.id)}
                          disabled={!canEdit}
                        />
                        {job.name}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {jobs.length === 0 && (
            <p className="mt-3 text-sm text-ink-500">
              No job titles yet. Add them under Team → Departments → Job categories.
            </p>
          )}
        </div>

        <Select
          label="Default currency"
          value={form.default_currency}
          onChange={(e) => setForm({ ...form, default_currency: e.target.value })}
          disabled={!canEdit}
        >
          <option value="TZS">TZS</option>
          <option value="USD">USD</option>
          <option value="ZMW">ZMW</option>
        </Select>

        {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
        {saved && <p className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">Settings saved. New requests use this workflow.</p>}

        {canEdit && (
          <div className="flex justify-end border-t border-ink-100 pt-4">
            <Button type="submit" loading={saving}>
              Save settings
            </Button>
          </div>
        )}
        {!canEdit && (
          <p className="text-xs text-ink-400">Only an owner, admin, or Head of Department can change these settings.</p>
        )}
      </form>
    </Card>
  );
}
