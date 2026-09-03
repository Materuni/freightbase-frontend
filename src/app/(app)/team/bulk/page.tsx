"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Checkbox, Select } from "@/components/primitives";
import { ListFilterBar } from "@/components/ListFiltersCollapse";
import { IconUsers } from "@/components/icons";
import { useList } from "@/lib/useList";
import type { Choice, Department, TeamMember } from "../types";

function errText(e: any, fallback: string) {
  const d = e.response?.data;
  if (typeof d?.detail === "string") return d.detail;
  if (typeof d === "object" && d) return Object.values(d).flat().join(" ");
  return fallback;
}

export default function BulkUpdatesPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [archetype, setArchetype] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const { items: departments } = useList<Department>("/api/v1/departments/");
  const [options, setOptions] = useState<{ roles: Choice[]; archetypes: Choice[] }>({ roles: [], archetypes: [] });

  const load = () => api.get("/api/v1/auth/team/").then((r) => setMembers(apiList(r.data))).catch(() => setMembers([]));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    api.get("/api/v1/auth/team/role-options/").then((r) => setOptions(r.data)).catch(() => {});
  }, []);

  const displayed = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => `${m.display_name} ${m.email}`.toLowerCase().includes(q));
  }, [members, search]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function togglePage() {
    const allOn = displayed.length > 0 && displayed.every((m) => selected.has(m.id));
    setSelected(allOn ? new Set() : new Set(displayed.map((m) => m.id)));
  }

  async function apply() {
    setErr(null); setOk(null);
    if (selected.size === 0) { setErr("Select at least one member."); return; }
    if (!role && !archetype && !departmentId) { setErr("Choose at least one field to update."); return; }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { membership_ids: [...selected] };
      if (role) payload.role = role;
      if (archetype) payload.archetype = archetype;
      if (departmentId) payload.department_id = departmentId;
      await api.post("/api/v1/auth/team/bulk-update/", payload);
      setOk(`Updated ${selected.size} member${selected.size === 1 ? "" : "s"}.`);
      setSelected(new Set());
      load();
    } catch (e: any) {
      setErr(errText(e, "Bulk update failed."));
    } finally { setBusy(false); }
  }

  return (
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconUsers /></span> Bulk updates
      </h1>
      <p className="mb-6 text-sm text-ink-500">Apply the same role, job, or department to several people at once. Leave a field blank to leave it unchanged.</p>

      <Card className="mb-6 space-y-4 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select label="Workspace role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Leave unchanged</option>
            {options.roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </Select>
          <Select label="Job" value={archetype} onChange={(e) => setArchetype(e.target.value)}>
            <option value="">Leave unchanged</option>
            {options.archetypes.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </Select>
          <Select label="Department" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">Leave unchanged</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </div>
        {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}
        {ok && <p className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{ok}</p>}
        <div className="flex items-center justify-between">
          <p className="text-sm text-ink-500">{selected.size} selected</p>
          <Button onClick={apply} loading={busy} loadingLabel="Applying…">Apply bulk update</Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
      <ListFilterBar
        embedded
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search members…"
        trailing={
          <Button variant="ghost" onClick={togglePage}>{displayed.every((m) => selected.has(m.id)) && displayed.length > 0 ? "Clear page" : "Select page"}</Button>
        }
      />

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    checked={displayed.length > 0 && displayed.every((m) => selected.has(m.id))}
                    indeterminate={displayed.some((m) => selected.has(m.id)) && !displayed.every((m) => selected.has(m.id))}
                    aria-label="Select all on this page"
                    onChange={togglePage}
                  />
                </th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Department</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((m) => (
                <tr key={m.id} className="border-b border-ink-100 last:border-0">
                  <td className="px-4 py-3">
                    <Checkbox checked={selected.has(m.id)} aria-label={`Select ${m.display_name || m.email}`} onChange={() => toggle(m.id)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink-900">{m.display_name || m.email}</div>
                    <div className="text-xs text-ink-400">{m.email}</div>
                  </td>
                  <td className="px-4 py-3 capitalize">{m.role}</td>
                  <td className="px-4 py-3">{options.archetypes.find((a) => a.value === m.archetype)?.label ?? m.archetype}</td>
                  <td className="px-4 py-3">{m.department_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
