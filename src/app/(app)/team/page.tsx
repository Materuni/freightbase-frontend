"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Badge, Field, Select, Avatar } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ListFilterBar, countActiveFilters, filterFieldClass } from "@/components/ListFiltersCollapse";
import { IconUsers } from "@/components/icons";
import { useList } from "@/lib/useList";
import { BranchPicker } from "@/components/BranchPicker";
import type { Choice, Department, JobCategory, TeamMember } from "./types";

type ListTab = "all" | "active" | "suspended";

function errText(e: any, fallback: string) {
  const d = e.response?.data;
  if (e.response?.status === 402) return d?.detail ?? "This plan's team-member limit has been reached. Upgrade to add more.";
  if (d?.needs_new_account) return Array.isArray(d.detail) ? d.detail[0] : d.detail;
  if (typeof d?.detail === "string") return d.detail;
  if (typeof d === "object" && d) return Object.values(d).flat().join(" ");
  return fallback;
}

export default function TeamUsersPage() {
  const { email: myEmail } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [archetypeFilter, setArchetypeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [actionErr, setActionErr] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);

  const { items: departments } = useList<Department>("/api/v1/departments/");
  const [options, setOptions] = useState<{ roles: Choice[]; archetypes: Choice[] }>({ roles: [], archetypes: [] });

  const load = () => api.get("/api/v1/auth/team/").then((r) => setMembers(r.data)).catch(() => setMembers([]));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    api.get("/api/v1/auth/team/role-options/").then((r) => setOptions(r.data)).catch(() => {});
  }, []);

  const displayed = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return members.filter((m) => {
      if (tab === "active" && m.status !== "active") return false;
      if (tab === "suspended" && m.status !== "suspended") return false;
      if (roleFilter && m.role !== roleFilter) return false;
      if (archetypeFilter && m.archetype !== archetypeFilter) return false;
      if (departmentFilter && m.department_id !== departmentFilter) return false;
      if (q && !(`${m.display_name} ${m.email}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [members, tab, searchInput, roleFilter, archetypeFilter, departmentFilter]);

  const counts = useMemo(() => ({
    all: members.length,
    active: members.filter((m) => m.status === "active").length,
    suspended: members.filter((m) => m.status === "suspended").length,
  }), [members]);

  const tabs: { key: ListTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "suspended", label: "Suspended", count: counts.suspended },
  ];

  const activeOwners = members.filter((m) => m.role === "owner" && m.status === "active").length;
  const inviteRoles = options.roles.filter((r) => r.value !== "owner");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconUsers /></span> Users
          </h1>
          <p className="text-sm text-ink-500">Invite staff and assign workspace role, job, department, and branch.</p>
        </div>
        <Button onClick={() => setInviteOpen(true)}>+ Invite member</Button>
      </div>

      {actionErr && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{actionErr}</p>}

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
            }`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <ListFilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search name or email…"
        activeFilterCount={countActiveFilters({ roleFilter, archetypeFilter, departmentFilter })}
        onClear={() => { setRoleFilter(""); setArchetypeFilter(""); setDepartmentFilter(""); }}
      >
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Role: All</option>
          {options.roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select value={archetypeFilter} onChange={(e) => setArchetypeFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Job: All</option>
          {options.archetypes.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
        <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className={filterFieldClass}>
          <option value="">Department: All</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </ListFilterBar>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {displayed.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-ink-400">No members match.</td></tr>
              )}
              {displayed.map((m) => {
                const job = options.archetypes.find((a) => a.value === m.archetype)?.label
                  ?? (m.archetype === "none" ? "—" : m.archetype);
                const role = options.roles.find((r) => r.value === m.role)?.label ?? m.role;
                return (
                  <tr key={m.id} className="border-b border-ink-100 last:border-0">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={m.display_name || m.email} />
                        <span className="font-semibold text-ink-900">
                          {m.display_name || m.email}
                          {m.email === myEmail && <span className="ml-1 font-normal text-ink-400">(you)</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-600">{m.email}</td>
                    <td className="px-4 py-3 capitalize text-ink-700">{role}</td>
                    <td className="px-4 py-3 text-ink-700">{job}</td>
                    <td className="px-4 py-3 text-ink-700">{m.department_name ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-700">{m.branch_name ?? "—"}</td>
                    <td className="px-4 py-3"><Badge value={m.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => { setActionErr(null); setEditMember(m); }}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        roles={inviteRoles}
        archetypes={options.archetypes}
        departments={departments}
        onSaved={() => { setInviteOpen(false); load(); }}
      />
      {editMember && (
        <EditModal
          member={editMember}
          myEmail={myEmail}
          activeOwners={activeOwners}
          roles={options.roles}
          archetypes={options.archetypes}
          departments={departments}
          onClose={() => setEditMember(null)}
          onSaved={() => { setEditMember(null); load(); }}
          onError={setActionErr}
        />
      )}
    </div>
  );
}

function MemberOrgFields({
  role, archetype, departmentId, jobCategoryId, branchId, roles, archetypes, departments, jobCategories,
  onChange, includeOwner, lockRole,
}: {
  role: string; archetype: string; departmentId: string; jobCategoryId: string; branchId: string;
  roles: Choice[]; archetypes: Choice[]; departments: Department[]; jobCategories: JobCategory[];
  onChange: (patch: Record<string, string>) => void;
  includeOwner?: boolean;
  lockRole?: boolean;
}) {
  const roleChoices = includeOwner ? roles : roles.filter((r) => r.value !== "owner");
  const jobs = jobCategories.filter((j) => !departmentId || j.department === departmentId);
  return (
    <>
      <Select label="Workspace role" value={role} onChange={(e) => onChange({ role: e.target.value })} disabled={lockRole}>
        {roleChoices.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </Select>
      <Select label="Job" value={archetype} onChange={(e) => onChange({ archetype: e.target.value })}
        hint="Head of Finance approves branch money. Cashiers can pay cash requests.">
        {archetypes.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
      </Select>
      <Select label="Department" value={departmentId} onChange={(e) => onChange({ department_id: e.target.value, job_category_id: "" })}>
        <option value="">No department</option>
        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </Select>
      <Select label="Job category" value={jobCategoryId} onChange={(e) => onChange({ job_category_id: e.target.value })} disabled={!departmentId}>
        <option value="">None</option>
        {jobs.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
      </Select>
      <BranchPicker
        label="Branch"
        value={branchId || null}
        onChange={(id) => onChange({ branch_id: id })}
        onlyAccessible={false}
        hint="Used when this person processes cash or mobile payments."
      />
    </>
  );
}

function InviteModal({ open, onClose, roles, archetypes, departments, onSaved }: {
  open: boolean; onClose: () => void; roles: Choice[]; archetypes: Choice[]; departments: Department[];
  onSaved: () => void;
}) {
  const { items: jobCategories } = useList<JobCategory>("/api/v1/job-categories/");
  const [f, setF] = useState({
    email: "", first_name: "", last_name: "", password: "",
    role: "staff", archetype: "none", department_id: "", job_category_id: "", branch_id: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setF({ email: "", first_name: "", last_name: "", password: "", role: "staff", archetype: "none", department_id: "", job_category_id: "", branch_id: "" });
    setErr(null);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post("/api/v1/auth/team/", {
        ...f,
        department_id: f.department_id || null,
        job_category_id: f.job_category_id || null,
        branch_id: f.branch_id || null,
      });
      onSaved();
    } catch (e: any) {
      setErr(errText(e, "Invite failed"));
    } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Invite team member" size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" name="email" autoComplete="off" value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })} required autoFocus />
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} />
          <Field label="Last name" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} />
        </div>
        <Field label="Temporary password" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} minLength={8} />
        <p className="text-xs text-ink-400">
          Already have a Freightbase account? They&apos;ll be added with their existing login — name and password
          above are only used to create a brand-new account if this email isn&apos;t registered yet.
        </p>
        <MemberOrgFields
          role={f.role} archetype={f.archetype} departmentId={f.department_id} jobCategoryId={f.job_category_id} branchId={f.branch_id}
          roles={roles} archetypes={archetypes} departments={departments} jobCategories={jobCategories}
          onChange={(patch) => setF({ ...f, ...patch })}
        />
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Add to workspace"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function EditModal({ member, myEmail, activeOwners, roles, archetypes, departments, onClose, onSaved, onError }: {
  member: TeamMember; myEmail: string | null; activeOwners: number;
  roles: Choice[]; archetypes: Choice[]; departments: Department[];
  onClose: () => void; onSaved: () => void; onError: (msg: string) => void;
}) {
  const { items: jobCategories } = useList<JobCategory>("/api/v1/job-categories/");
  const [f, setF] = useState({
    role: member.role, archetype: member.archetype,
    department_id: member.department_id ?? "", job_category_id: member.job_category_id ?? "",
    branch_id: member.branch_id ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const isSelf = member.email === myEmail;
  const isSoleActiveOwner = member.role === "owner" && member.status === "active" && activeOwners <= 1;
  const suspendLocked = member.status === "active" && (isSelf || isSoleActiveOwner);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.patch(`/api/v1/auth/team/${member.id}/`, {
        role: f.role,
        archetype: f.archetype,
        department_id: f.department_id || null,
        job_category_id: f.job_category_id || null,
        branch_id: f.branch_id || null,
      });
      onSaved();
    } catch (e: any) {
      setErr(errText(e, "Couldn't update member."));
    } finally { setBusy(false); }
  }

  async function toggleStatus() {
    setBusy(true); setErr(null);
    try {
      await api.patch(`/api/v1/auth/team/${member.id}/`, {
        status: member.status === "active" ? "suspended" : "active",
      });
      onSaved();
    } catch (e: any) {
      const msg = errText(e, "Couldn't update status.");
      setErr(msg);
      onError(msg);
    } finally { setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title="Edit member" subtitle={member.display_name || member.email} size="lg">
      <form onSubmit={save} className="space-y-4">
        <MemberOrgFields
          role={f.role} archetype={f.archetype} departmentId={f.department_id} jobCategoryId={f.job_category_id} branchId={f.branch_id}
          roles={roles} archetypes={archetypes} departments={departments} jobCategories={jobCategories}
          onChange={(patch) => setF({ ...f, ...patch })} includeOwner lockRole={isSoleActiveOwner}
        />
        {isSoleActiveOwner && (
          <p className="text-xs text-ink-400">This is the only active owner. Promote someone else before changing their role or suspending them.</p>
        )}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button type="button" variant="ghost" disabled={busy || suspendLocked} onClick={toggleStatus}
            title={isSelf ? "You can't suspend your own account." : isSoleActiveOwner ? "This workspace needs at least one active owner." : undefined}>
            {member.status === "active" ? "Suspend" : "Restore"}
          </Button>
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
