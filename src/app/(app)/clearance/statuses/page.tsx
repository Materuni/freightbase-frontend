"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Field, RowActionButton, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ConfirmActionDialog as ConfirmModal } from "@/components/ConfirmActionDialog";
import { ListCardHeader } from "@/components/ListCardHeader";
import { IconCheck } from "@/components/icons";
import { formatDisplayLabel } from "@/lib/textFormatting";

/**
 * Manage clearance statuses (Thosmamis "Manage statuses").
 * A status belongs to every desk that uses it -- one entry, several
 * departments -- instead of being created once per desk. Statuses are never
 * deleted, only switched off: history keeps pointing at them, and switched-off
 * ones drop out of the Update status list. HODs, owners and admins manage it.
 */

interface ManagedStatus {
  key: string;
  name: string;
  departments: string[];
  switched_off_departments: string[];
  events_count: number;
  active: boolean;
  created_at: string | null;
}

const DEPT_LABEL: Record<string, string> = { Secretary: "Secretary", Declaration: "Declaration", Operation: "Operations", Finance: "Finance" };
const DEPT_TONE: Record<string, string> = {
  Secretary: "bg-ink-100 text-ink-700",
  Declaration: "bg-brand-50 text-brand-700",
  Operation: "bg-accent-50 text-accent-700",
  Finance: "bg-success-50 text-success-700",
};

const label = (name: string) => formatDisplayLabel(name.replace(/_/g, " ")) || name;

export default function ClearanceStatusesPage() {
  const canManage = usePermissions((s) => s.isOwnerOrHOD);
  const [rows, setRows] = useState<ManagedStatus[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<"active" | "off">("active");
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("");
  const [use, setUse] = useState("");

  const [editing, setEditing] = useState<ManagedStatus | "new" | null>(null);
  const [form, setForm] = useState<{ name: string; departments: string[] }>({ name: "", departments: [] });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState<ManagedStatus | null>(null);
  const [switchBusy, setSwitchBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    return api.get<{ departments: string[]; results: ManagedStatus[] }>("/api/v1/clearance-statuses/")
      .then((r) => { setRows(r.data.results); setDepartments(r.data.departments); setLoadError(null); })
      .catch(() => setLoadError("Couldn't load the status list."))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const counts = useMemo(() => ({
    active: rows.filter((r) => r.active).length,
    off: rows.filter((r) => !r.active).length,
  }), [rows]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows
      .filter((r) => (tab === "active" ? r.active : !r.active))
      .filter((r) => !term || r.name.toLowerCase().includes(term))
      .filter((r) => !dept || [...r.departments, ...r.switched_off_departments].includes(dept))
      .filter((r) => (use === "used" ? r.events_count > 0 : use === "unused" ? r.events_count === 0 : use === "shared" ? r.departments.length > 1 : true))
      // Newest first: a status somebody just added is the one they came to check.
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  }, [rows, tab, search, dept, use]);

  const nameClash = useMemo(() => {
    const key = form.name.trim().replace(/\s+/g, " ").toLowerCase();
    if (!key) return null;
    const own = editing && editing !== "new" ? editing.key : null;
    return rows.find((r) => r.key === key && r.key !== own) ?? null;
  }, [form.name, rows, editing]);

  function open(row: ManagedStatus | "new") {
    setEditing(row);
    setForm(row === "new" ? { name: "", departments: [] } : { name: row.name, departments: [...row.departments] });
    setFormError(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return setFormError("Enter the status name.");
    if (form.departments.length === 0) return setFormError("Pick at least one department.");
    if (nameClash) return setFormError(`"${label(nameClash.name)}" already exists${nameClash.active ? "" : " (switched off — switch it back on instead)"}.`);
    setSaving(true); setFormError(null);
    try {
      if (editing === "new") await api.post("/api/v1/clearance-statuses/", form);
      else await api.patch("/api/v1/clearance-statuses/", { ...form, original_name: (editing as ManagedStatus).name });
      setEditing(null);
      await load();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || "Couldn't save the status.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmSwitch() {
    if (!switching) return;
    setSwitchBusy(true);
    try {
      await api.post("/api/v1/clearance-statuses/switch/", { name: switching.name, on: !switching.active });
      setSwitching(null);
      await load();
    } catch {
      setLoadError("Couldn't change that status.");
    } finally {
      setSwitchBusy(false);
    }
  }

  const tabBtn = (id: "active" | "off", text: string, n: number) => (
    <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
      className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${tab === id ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800"}`}>
      {text} <span className="ml-1 tabular-nums text-ink-400">{n}</span>
    </button>
  );

  return (
    <Card className="overflow-hidden p-0">
      <ListCardHeader
        title="Clearance statuses"
        subtitle="The statuses each desk picks from when updating a file. Switch one off to retire it; history keeps it."
        icon={<span className="text-brand-500"><IconCheck /></span>}
        actions={canManage ? <Button onClick={() => open("new")}>Add status</Button> : undefined}
      />

      <div className="flex flex-col gap-3 border-b border-ink-100 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-ink-100 p-0.5" role="tablist">
          {tabBtn("active", "Active", counts.active)}
          {tabBtn("off", "Switched off", counts.off)}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-[38rem]">
          <Field dense placeholder="Search statuses" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search statuses" />
          <Select dense aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d} value={d}>{DEPT_LABEL[d] ?? d}</option>)}
          </Select>
          <Select dense aria-label="Use" value={use} onChange={(e) => setUse(e.target.value)}>
            <option value="">Any use</option>
            <option value="used">Used on files</option>
            <option value="unused">Never used</option>
            <option value="shared">Shared by two or more desks</option>
          </Select>
        </div>
      </div>

      {loadError && <p className="mx-5 mt-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{loadError}</p>}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-ink-200">
          <thead className="bg-ink-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-ink-500">Status</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-ink-500">Departments</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-ink-500">Times used</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-ink-500">Added</th>
              {canManage && <th className="px-5 py-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && rows.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-ink-400">Loading statuses…</td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-ink-500">
                {tab === "active" ? "No statuses match." : "No switched-off statuses."}
              </td></tr>
            ) : shown.map((r) => (
              <tr key={r.key} className="hover:bg-ink-50/60">
                <td className="px-5 py-3 text-sm font-medium text-ink-900">{label(r.name)}</td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {r.departments.map((d) => (
                      <span key={d} className={`rounded-md px-2 py-0.5 text-xs font-medium ${DEPT_TONE[d] ?? "bg-ink-100 text-ink-700"}`}>{DEPT_LABEL[d] ?? d}</span>
                    ))}
                    {tab === "off" && r.switched_off_departments.map((d) => (
                      <span key={d} className="rounded-md bg-ink-50 px-2 py-0.5 text-xs font-medium text-ink-400 line-through">{DEPT_LABEL[d] ?? d}</span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-3 text-sm tabular-nums text-ink-600">{r.events_count ? r.events_count.toLocaleString() : <span className="text-ink-400">Never</span>}</td>
                <td className="whitespace-nowrap px-5 py-3 text-sm text-ink-500">
                  {r.created_at ? new Date(r.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                </td>
                {canManage && (
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {r.active && <RowActionButton onClick={() => open(r)}>Edit</RowActionButton>}
                      <RowActionButton tone={r.active ? "error" : "brand"} onClick={() => setSwitching(r)}>
                        {r.active ? "Switch off" : "Switch on"}
                      </RowActionButton>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={editing !== null} onClose={() => !saving && setEditing(null)}
        title={editing === "new" ? "Add status" : "Edit status"}
        subtitle="One status can be used by several desks. Pick every department that should see it.">
        <form onSubmit={save} className="space-y-4">
          <Field label="Status name" required autoFocus placeholder="e.g. Assessment issued" value={form.name}
            error={nameClash ? `Already exists${nameClash.active ? "" : " (switched off)"}.` : undefined}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <div>
            <span className="mb-2 block text-sm font-medium text-ink-700">Departments</span>
            <div className="flex flex-wrap gap-2">
              {departments.map((d) => {
                const on = form.departments.includes(d);
                return (
                  <button key={d} type="button" aria-pressed={on}
                    onClick={() => setForm((f) => ({ ...f, departments: on ? f.departments.filter((x) => x !== d) : [...f.departments, d] }))}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${on ? "border-brand-300 bg-brand-50 text-brand-700" : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"}`}>
                    {on && <IconCheck className="h-3.5 w-3.5" />}{DEPT_LABEL[d] ?? d}
                  </button>
                );
              })}
            </div>
            {editing && editing !== "new" && editing.events_count > 0 && (
              <p className="mt-2 text-xs text-ink-500">Used {editing.events_count} time(s). Removing a department only hides it there; history is kept.</p>
            )}
          </div>
          {formError && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" disabled={saving} onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={Boolean(nameClash)}>{editing === "new" ? "Add status" : "Save changes"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={switching !== null}
        onClose={() => !switchBusy && setSwitching(null)}
        onConfirm={() => void confirmSwitch()}
        loading={switchBusy}
        title={switching?.active ? "Switch off status" : "Switch status back on"}
        subtitle={switching?.active
          ? `"${switching ? label(switching.name) : ""}" will no longer appear when updating a file. Files that already have it keep it in their history.`
          : `"${switching ? label(switching.name) : ""}" will appear again for ${(switching?.switched_off_departments ?? []).map((d) => DEPT_LABEL[d] ?? d).join(", ") || "its departments"}.`}
        question={switching?.active ? "You can switch it back on at any time. Continue?" : "Continue?"}
        confirmLabel={switching?.active ? "Switch off" : "Switch on"}
        variant={switching?.active ? "danger" : "primary"}
      />
    </Card>
  );
}
