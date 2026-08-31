"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, Select, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DetailTabs } from "@/components/DetailTabs";
import { IconBuilding } from "@/components/icons";
import { useList } from "@/lib/useList";
import { DEPARTMENT_CATEGORIES, type Department, type JobCategory } from "../types";

function errText(e: any, fallback: string) {
  const d = e.response?.data;
  if (typeof d?.detail === "string") return d.detail;
  if (typeof d === "object" && d) return Object.values(d).flat().join(" ");
  return fallback;
}

export default function DepartmentsPage() {
  return (
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconBuilding /></span> Departments
      </h1>
      <p className="mb-6 text-sm text-ink-500">Org units HODs belong to, plus job-category labels within each one.</p>
      <DetailTabs
        tabs={[
          { key: "departments", label: "Departments", content: <DepartmentsTab /> },
          { key: "jobs", label: "Job categories", content: <JobCategoriesTab /> },
        ]}
      />
    </div>
  );
}

function DepartmentsTab() {
  const { items, loading, reload } = useList<Department>("/api/v1/departments/");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Department | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function remove(d: Department) {
    if (!confirm(`Delete ${d.name}? Members will need a new department.`)) return;
    setErr(null);
    try {
      await api.delete(`/api/v1/departments/${d.id}/`);
      reload();
    } catch (e: any) {
      setErr(errText(e, "Couldn't delete department."));
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setEdit(null); setOpen(true); }}>+ New department</Button>
      </div>
      {err && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">People</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={5} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-400">No departments yet.</td></tr>
              )}
              {!loading && items.map((d) => (
                <tr key={d.id} className="border-b border-ink-100 last:border-0">
                  <td className="px-4 py-3 font-semibold text-ink-900">{d.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-600">{d.code}</td>
                  <td className="px-4 py-3 capitalize text-ink-700">{d.category.replace("_", " ")}</td>
                  <td className="px-4 py-3"><Badge value={`${d.employee_count ?? 0}`} /></td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => { setEdit(d); setOpen(true); }}>Edit</Button>
                    <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => remove(d)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <DepartmentModal
        open={open}
        initial={edit}
        onClose={() => setOpen(false)}
        onSaved={() => { setOpen(false); reload(); }}
      />
    </div>
  );
}

function DepartmentModal({ open, initial, onClose, onSaved }: {
  open: boolean; initial: Department | null; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState({ name: "", code: "", category: "other", description: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setF({
      name: initial?.name ?? "",
      code: initial?.code ?? "",
      category: initial?.category ?? "other",
      description: initial?.description ?? "",
    });
    setErr(null);
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const payload = { ...f, code: f.code.toUpperCase() };
      if (initial) await api.patch(`/api/v1/departments/${initial.id}/`, payload);
      else await api.post("/api/v1/departments/", payload);
      onSaved();
    } catch (e: any) {
      setErr(errText(e, "Couldn't save department."));
    } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit department" : "New department"}
      subtitle={initial ? "Rename or recategorise this department." : "Departments group staff for routing, approvals, and seats."}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" placeholder="e.g. Finance" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus />
        <Field label="Code" placeholder="e.g. FIN" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} required hint="Short unique code, e.g. FIN or OPS." />
        <Select label="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          {DEPARTMENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Select>
        <Field label="Description" placeholder="What does this department handle?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        {err && <p className="text-sm text-error-600">{err}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy} loadingLabel="Saving…">Save</Button>
        </div>
      </form>
    </Modal>
  );
}

function JobCategoriesTab() {
  const { items: departments } = useList<Department>("/api/v1/departments/");
  const { items, loading, reload } = useList<JobCategory>("/api/v1/job-categories/");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<JobCategory | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function remove(j: JobCategory) {
    if (!confirm(`Delete ${j.name}?`)) return;
    setErr(null);
    try {
      await api.delete(`/api/v1/job-categories/${j.id}/`);
      reload();
    } catch (e: any) {
      setErr(errText(e, "Couldn't delete job category."));
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setEdit(null); setOpen(true); }} disabled={departments.length === 0}>+ New job category</Button>
      </div>
      {departments.length === 0 && (
        <p className="mb-4 text-sm text-ink-500">Create a department first, then add job categories under it.</p>
      )}
      {err && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Can pay cash</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={5} />}
              {!loading && items.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-400">No job categories yet.</td></tr>
              )}
              {!loading && items.map((j) => (
                <tr key={j.id} className="border-b border-ink-100 last:border-0">
                  <td className="px-4 py-3 font-semibold text-ink-900">{j.name}</td>
                  <td className="px-4 py-3 text-ink-700">{j.department_name}</td>
                  <td className="px-4 py-3 text-ink-700">{j.can_process_payments ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-ink-500">{j.description || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => { setEdit(j); setOpen(true); }}>Edit</Button>
                    <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => remove(j)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <JobCategoryModal
        open={open}
        initial={edit}
        departments={departments}
        onClose={() => setOpen(false)}
        onSaved={() => { setOpen(false); reload(); }}
      />
    </div>
  );
}

function JobCategoryModal({ open, initial, departments, onClose, onSaved }: {
  open: boolean; initial: JobCategory | null; departments: Department[];
  onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState({ name: "", department: "", description: "", can_process_payments: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setF({
      name: initial?.name ?? "",
      department: String(initial?.department ?? departments[0]?.id ?? ""),
      description: initial?.description ?? "",
      can_process_payments: Boolean(initial?.can_process_payments),
    });
    setErr(null);
  }, [open, initial, departments]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      if (initial) await api.patch(`/api/v1/job-categories/${initial.id}/`, f);
      else await api.post("/api/v1/job-categories/", f);
      onSaved();
    } catch (e: any) {
      setErr(errText(e, "Couldn't save job category."));
    } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Edit job category" : "New job category"}
      subtitle={initial ? "Update this seat’s name or department." : "A job title under a department — Cashier, Accountant, Secretary, and so on."}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" placeholder="e.g. Accountant" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus />
        <Select label="Department" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} required>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
        <Field label="Description" placeholder="What does this job cover?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <label className="flex items-start gap-2 text-sm text-ink-800">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-ink-300 text-brand-600"
            checked={f.can_process_payments}
            onChange={(e) => setF({ ...f, can_process_payments: e.target.checked })}
          />
          <span>
            Can process cash payments
            <span className="mt-0.5 block text-xs font-normal text-ink-500">
              People with this job title may pay (and cancel) cash requests. Head of department still pays only via the Head of Finance setting.
            </span>
          </span>
        </label>
        {err && <p className="text-sm text-error-600">{err}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy} loadingLabel="Saving…">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
