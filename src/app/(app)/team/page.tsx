"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { useAuth } from "@/lib/auth";
import { apexUrl } from "@/lib/tenant";
import { Button, Card, Badge, Field, Select, Avatar, TableSkeletonRows } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { MultiSelect } from "@/components/MultiSelect";
import { ListFilterBar, ListTabRibbon, countActiveFilters, FilterField } from "@/components/ListFiltersCollapse";
import { Pagination } from "@/components/Pagination";
import { IconUsers } from "@/components/icons";
import { DEFAULT_PAGE_SIZE, paginateLocal, useList } from "@/lib/useList";
import { usePersistedFilters } from "@/lib/persistFilters";
import { BranchPicker } from "@/components/BranchPicker";
import type { Choice, Department, JobCategory, TeamMember } from "./types";
import { PLATFORM_NAME } from "@/lib/brand";
import { LIST_CARD_HEADER, LIST_CARD_SUBTITLE, LIST_CARD_TITLE } from "@/components/ListCardHeader";

type ListTab = "all" | "active" | "invited" | "suspended";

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
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ListTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const { values: filters, setValues: setFilters, clear: clearFilters } = usePersistedFilters("shehena.team.filters.v1");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);

  const { items: departments } = useList<Department>("/api/v1/departments/");
  const { items: jobCategories } = useList<JobCategory>("/api/v1/job-categories/");
  const [options, setOptions] = useState<{ roles: Choice[]; archetypes: Choice[]; seats: Choice[] }>({
    roles: [], archetypes: [], seats: [{ value: "staff", label: "Member" }, { value: "head", label: "Head of department" }],
  });

  const load = () =>
    api.get(filters.department ? `/api/v1/auth/team/by-department/${filters.department}/` : "/api/v1/auth/team/")
      .then((r) => setMembers(apiList(r.data)))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  useEffect(() => { setLoading(true); load(); }, [filters.department]);
  useEffect(() => {
    api.get("/api/v1/auth/team/role-options/").then((r) => setOptions({
      roles: r.data.roles || [],
      archetypes: r.data.archetypes || [],
      seats: r.data.seats || [{ value: "staff", label: "Member" }, { value: "head", label: "Head of department" }],
    })).catch(() => {});
  }, []);

  const displayed = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return members.filter((m) => {
      if (tab === "active" && m.status !== "active") return false;
      if (tab === "invited" && m.status !== "invited") return false;
      if (tab === "suspended" && m.status !== "suspended") return false;
      if (filters.role && m.role !== filters.role) return false;
      if (filters.department && !(
        m.department_id === filters.department
        || (m.assignments || []).some((a) => a.department_id === filters.department)
      )) return false;
      if (q && !(`${m.display_name} ${m.email}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [members, tab, searchInput, filters]);

  useEffect(() => { setPage(1); }, [tab, searchInput, filters]);
  const paged = paginateLocal(displayed, page, pageSize);

  const counts = useMemo(() => ({
    all: members.length,
    active: members.filter((m) => m.status === "active").length,
    invited: members.filter((m) => m.status === "invited").length,
    suspended: members.filter((m) => m.status === "suspended").length,
  }), [members]);

  const tabs: { key: ListTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "invited", label: "Invited", count: counts.invited },
    { key: "suspended", label: "Suspended", count: counts.suspended },
  ];

  const activeOwners = members.filter((m) => m.role === "owner" && m.status === "active").length;
  const inviteRoles = options.roles.filter((r) => r.value !== "owner");

  return (
    <div>
      {actionErr && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{actionErr}</p>}

      <Card className="overflow-hidden">
        <div className={LIST_CARD_HEADER}>
          <div>
            <h1 className={LIST_CARD_TITLE}>
              <span className="text-brand-500"><IconUsers /></span> Users
            </h1>
            <p className={LIST_CARD_SUBTITLE}>Invite staff by email. They set their name and password when they accept.</p>
          </div>
          <Button onClick={() => setInviteOpen(true)}>+ Invite member</Button>
        </div>
      <ListFilterBar
        embedded
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search name or email…"
        activeFilterCount={countActiveFilters(filters)}
        onClear={clearFilters}
        defaultOpen={countActiveFilters(filters) > 0}
        tabs={<ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as ListTab)} />}
      >
        <FilterField label="Access">
          <Select value={filters.role ?? ""} onChange={(e) => setFilters((s) => ({ ...s, role: e.target.value }))}>
            <option value="">All</option>
            {options.roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </Select>
        </FilterField>
        <FilterField label="Department">
          <Select value={filters.department ?? ""} onChange={(e) => setFilters((s) => ({ ...s, department: e.target.value }))}>
            <option value="">All</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </FilterField>
      </ListFilterBar>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Access</th>
                <th className="px-4 py-3">Assignment</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && <TableSkeletonRows columns={7} />}
              {!loading && paged.pageItems.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">No members match.</td></tr>
              )}
              {!loading && paged.pageItems.map((m) => {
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
                    <td className="px-4 py-3 text-ink-700">{assignmentSummary(m)}</td>
                    <td className="px-4 py-3 text-ink-700">{m.branch_name ?? "—"}</td>
                    <td className="px-4 py-3"><Badge value={m.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {m.status === "invited" ? (
                        <span className="inline-flex gap-1">
                          {m.invite_code && (
                            <Button type="button" variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={async () => {
                              await navigator.clipboard.writeText(`${apexUrl()}/invite?code=${encodeURIComponent(m.invite_code!)}`);
                            }}>Copy link</Button>
                          )}
                          <Button type="button" variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={async () => {
                            try {
                              await api.delete(`/api/v1/auth/team/invites/${m.id}/`);
                              load();
                            } catch (e: any) {
                              setActionErr(errText(e, "Couldn't revoke invite."));
                            }
                          }}>Revoke</Button>
                        </span>
                      ) : (
                        <Button variant="ghost" className="!px-3 !py-1.5 text-xs" onClick={() => { setActionErr(null); setEditMember(m); }}>
                          Edit
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={paged.page} pageSize={pageSize} count={paged.count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        roles={inviteRoles}
        seats={options.seats}
        departments={departments}
        jobCategories={jobCategories}
        onSaved={() => { setInviteOpen(false); load(); }}
      />
      {editMember && (
        <EditModal
          member={editMember}
          myEmail={myEmail}
          activeOwners={activeOwners}
          roles={options.roles}
          seats={options.seats}
          departments={departments}
          jobCategories={jobCategories}
          onClose={() => setEditMember(null)}
          onSaved={() => { setEditMember(null); load(); }}
          onError={setActionErr}
        />
      )}
    </div>
  );
}

function assignmentSummary(m: TeamMember): string {
  const rows = m.assignments || [];
  const home = rows.find((a) => a.is_home);
  if (!home) return m.department_name ?? "—";
  const desk = m.job_category_name;
  const homeText = home.seat === "head"
    ? `Head of ${home.department_name}`
    : desk
      ? `${home.department_name} · ${desk}`
      : home.department_name;
  const extras = rows.filter((a) => !a.is_home);
  if (!extras.length) return homeText;
  return `${homeText} · also ${extras.map((a) => a.department_name).join(", ")}`;
}

function isFinanceDept(dept: Department | undefined) {
  return Boolean(dept && (dept.category === "finance" || dept.name.toLowerCase().includes("finance")));
}

function positionHint(dept: Department | undefined, seat: string) {
  if (!dept) return "Pick a department first, then choose their position.";
  if (isFinanceDept(dept) && seat === "head") return "Head of Finance — they approve payments.";
  if (seat === "head") return `Receives work submitted by ${dept.name} members.`;
  if (isFinanceDept(dept)) return "Works Finance files.";
  return `Works ${dept.name} files and submits them to the head.`;
}

function extraAssignmentsPayload(ids: string[]) {
  return ids.map((department_id) => ({ department_id }));
}

type TeamRole = TeamMember["role"];
type TeamSeat = NonNullable<TeamMember["home_seat"]>;
type MemberOrgValues = {
  role: TeamRole;
  home_department_id: string;
  home_seat: TeamSeat;
  extras: string[];
  branch_id: string;
  job_category_id: string;
};

function MemberOrgFields({
  role, homeDepartmentId, homeSeat, extras, branchId, jobCategoryId, roles, seats, departments, jobCategories,
  onChange, includeOwner, lockRole,
}: {
  role: TeamRole; homeDepartmentId: string; homeSeat: TeamSeat; extras: string[]; branchId: string;
  jobCategoryId?: string;
  roles: Choice[]; seats: Choice[]; departments: Department[]; jobCategories: JobCategory[];
  onChange: (patch: Partial<MemberOrgValues>) => void;
  includeOwner?: boolean;
  lockRole?: boolean;
}) {
  const roleChoices = includeOwner ? roles : roles.filter((r) => r.value !== "owner");
  const seatChoices = seats.length ? seats : [{ value: "staff", label: "Member" }, { value: "head", label: "Head of department" }];
  const extraOptions = departments
    .filter((d) => d.id !== homeDepartmentId)
    .map((d) => ({ value: d.id, label: d.name }));
  const homeDept = departments.find((d) => d.id === homeDepartmentId);
  const jobsForDept = jobCategories.filter((j) => String(j.department) === homeDepartmentId);

  return (
    <>
      <Select label="Access" value={role} onChange={(e) => onChange({ role: e.target.value as TeamRole })} disabled={lockRole}
        hint="Workspace access — who can invite people and change settings.">
        {roleChoices.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </Select>
      <Select label="Department" value={homeDepartmentId} onChange={(e) => {
        const next = e.target.value;
        onChange({
          home_department_id: next,
          extras: extras.filter((id) => id !== next),
          job_category_id: "",
        });
      }} hint="The team they belong to day to day.">
        <option value="">Unassigned</option>
        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </Select>
      <Select label="Position" value={homeSeat} onChange={(e) => onChange({ home_seat: e.target.value as TeamSeat })} disabled={!homeDepartmentId}
        hint={positionHint(homeDept, homeSeat)}>
        {seatChoices.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </Select>
      <Select
        label="Job title"
        value={jobCategoryId ?? ""}
        onChange={(e) => onChange({ job_category_id: e.target.value })}
        disabled={!homeDepartmentId}
        hint={homeDepartmentId
          ? "Optional desk under this department. Who can pay cash is a flag on the job title, not a separate payment desk."
          : "Pick a department first to see its job titles."}
      >
        <option value="">No job title</option>
        {jobsForDept.map((j) => (
          <option key={j.id} value={j.id}>
            {j.name}{j.can_process_payments ? " (can pay cash)" : ""}
          </option>
        ))}
      </Select>
      <MultiSelect
        label="Additional departments"
        values={extras}
        onChange={(next) => onChange({ extras: next })}
        options={extraOptions}
        disabled={!homeDepartmentId}
        placeholder="Select departments…"
        hint="Optional. They work these as a member — Head of department is only for the department above."
      />
      <BranchPicker
        label="Branch"
        value={branchId || null}
        onChange={(id) => onChange({ branch_id: id })}
        onlyAccessible={false}
        hint="Needed if they process cash or mobile payments."
      />
    </>
  );
}

function InviteModal({ open, onClose, roles, seats, departments, jobCategories, onSaved }: {
  open: boolean; onClose: () => void; roles: Choice[]; seats: Choice[]; departments: Department[];
  jobCategories: JobCategory[];
  onSaved: () => void;
}) {
  const [f, setF] = useState<MemberOrgValues & { email: string }>({
    email: "",
    role: "staff", home_department_id: "", home_seat: "staff", extras: [], branch_id: "",
    job_category_id: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState<{ email: string; invite_code: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setF({
      email: "",
      role: "staff", home_department_id: "", home_seat: "staff", extras: [], branch_id: "",
      job_category_id: "",
    });
    setErr(null);
    setSent(null);
    setCopied(false);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const { data } = await api.post("/api/v1/auth/team/", {
        email: f.email,
        role: f.role,
        home_department_id: f.home_department_id || null,
        home_seat: f.home_seat,
        extra_assignments: extraAssignmentsPayload(f.extras),
        branch_id: f.branch_id || null,
        job_category_id: f.job_category_id || null,
      });
      if (data?.status === "invited" && data.invite_code) {
        setSent({ email: data.email, invite_code: data.invite_code });
        return;
      }
      onSaved();
    } catch (e: any) {
      setErr(errText(e, "Invite failed"));
    } finally { setBusy(false); }
  }

  async function copyLink() {
    if (!sent) return;
    await navigator.clipboard.writeText(`${apexUrl()}/invite?code=${encodeURIComponent(sent.invite_code)}`);
    setCopied(true);
  }

  if (sent) {
    return (
      <Modal open={open} onClose={() => onSaved()} title="Invite sent" size="lg"
        subtitle="Share this link so they can join the workspace.">
        <div className="space-y-4">
          <p className="text-sm text-ink-600">
            Share this link with <span className="font-semibold">{sent.email}</span>. They&apos;ll set their name and password when they accept.
          </p>
          <div className="flex gap-2">
            <input readOnly value={`${apexUrl()}/invite?code=${sent.invite_code}`}
              className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-ink-50 px-3.5 py-2.5 text-xs text-ink-700" />
            <Button type="button" onClick={copyLink}>{copied ? "Copied" : "Copy"}</Button>
          </div>
          <p className="text-xs text-ink-400">Email delivery isn&apos;t wired yet — copy the link and send it yourself for now.</p>
          <div className="flex justify-end pt-2">
            <Button type="button" onClick={() => onSaved()}>Done</Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Invite team member" size="lg"
      subtitle="They'll join this workspace with the role, department, and payment branch you pick.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" placeholder="name@company.com" type="email" name="email" autoComplete="off" value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })} required autoFocus />
        <p className="text-xs text-ink-400">
          If they already have a {PLATFORM_NAME} account, they&apos;ll be added immediately with their existing login.
          Otherwise they&apos;ll get a link to set their name and password.
        </p>
        <MemberOrgFields
          role={f.role} homeDepartmentId={f.home_department_id} homeSeat={f.home_seat}
          extras={f.extras} branchId={f.branch_id} jobCategoryId={f.job_category_id}
          roles={roles} seats={seats} departments={departments} jobCategories={jobCategories}
          onChange={(patch) => setF({ ...f, ...patch })}
        />
        {err && <p className="text-sm text-error-600">{err}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy} loadingLabel="Sending…">Send invite</Button>
        </div>
      </form>
    </Modal>
  );
}

function EditModal({ member, myEmail, activeOwners, roles, seats, departments, jobCategories, onClose, onSaved, onError }: {
  member: TeamMember; myEmail: string | null; activeOwners: number;
  roles: Choice[]; seats: Choice[]; departments: Department[]; jobCategories: JobCategory[];
  onClose: () => void; onSaved: () => void; onError: (msg: string) => void;
}) {
  const [f, setF] = useState<MemberOrgValues>({
    role: member.role,
    home_department_id: member.home_department_id ?? member.department_id ?? "",
    home_seat: member.home_seat ?? "staff",
    extras: (member.assignments || []).filter((a) => !a.is_home).map((a) => a.department_id),
    branch_id: member.branch_id ?? "",
    job_category_id: member.job_category_id ?? "",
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
        home_department_id: f.home_department_id || null,
        home_seat: f.home_seat,
        extra_assignments: extraAssignmentsPayload(f.extras),
        branch_id: f.branch_id || null,
        job_category_id: f.job_category_id || null,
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
    <Modal open onClose={onClose} title="Edit member"
      subtitle={`Update role, department, and payment branch for ${member.display_name || member.email}.`} size="lg">
      <form onSubmit={save} className="space-y-4">
        <MemberOrgFields
          role={f.role} homeDepartmentId={f.home_department_id} homeSeat={f.home_seat}
          extras={f.extras} branchId={f.branch_id} jobCategoryId={f.job_category_id}
          roles={roles} seats={seats} departments={departments} jobCategories={jobCategories}
          onChange={(patch) => setF({ ...f, ...patch })} includeOwner lockRole={isSoleActiveOwner}
        />
        {isSoleActiveOwner && (
          <p className="text-xs text-ink-400">This is the only active owner. Promote someone else before changing their role or suspending them.</p>
        )}
        {err && <p className="text-sm text-error-600">{err}</p>}
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button type="button" variant="ghost" disabled={busy || suspendLocked} onClick={toggleStatus}
            title={isSelf ? "You can't suspend your own account." : isSoleActiveOwner ? "This workspace needs at least one active owner." : undefined}>
            {member.status === "active" ? "Suspend" : "Restore"}
          </Button>
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={busy} loadingLabel="Saving…">Save</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
