"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { Button, Card, Badge, Field, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { IconUsers } from "@/components/icons";

export default function Team() {
  const { email: myEmail } = useAuth();
  // Matches backend TeamMemberView's own `_is_admin()` check exactly (role
  // in owner/admin) — mutation actions (invite/edit role/suspend) are
  // admin-gated there; viewing the roster is open to any tenant member.
  const canManage = usePermissions((s) => s.isOwnerOrAdmin);
  const [members, setMembers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: "", first_name: "", last_name: "", password: "", role: "staff" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const load = () => api.get("/api/v1/auth/team/").then((r) => setMembers(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  function resetForm() {
    setF({ email: "", first_name: "", last_name: "", password: "", role: "staff" });
    setErr(null);
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post("/api/v1/auth/team/", f);
      setOpen(false); resetForm(); load();
    } catch (e: any) {
      const d = e.response?.data;
      if (e.response?.status === 402) {
        setErr(d?.detail ?? "This plan's team-member limit has been reached. Upgrade to add more.");
      } else if (d?.needs_new_account) {
        setErr(Array.isArray(d.detail) ? d.detail[0] : d.detail);
      } else {
        setErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Invite failed");
      }
    } finally { setBusy(false); }
  }

  async function setRole(id: string, role: string) {
    setActionErr(null);
    try { await api.patch(`/api/v1/auth/team/${id}/`, { role }); load(); }
    catch (e: any) { setActionErr(e.response?.data?.detail ?? "Couldn't update role."); }
  }

  async function toggle(m: any) {
    setActionErr(null);
    try { await api.patch(`/api/v1/auth/team/${m.id}/`, { status: m.status === "active" ? "suspended" : "active" }); load(); }
    catch (e: any) { setActionErr(e.response?.data?.detail ?? "Couldn't update status."); }
  }

  const activeOwners = members.filter((m) => m.role === "owner" && m.status === "active").length;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconUsers /></span> Team</h1>
          <p className="text-sm text-ink-500">Invite your staff into this workspace and manage their roles.</p>
        </div>
        {canManage && <Button onClick={() => { resetForm(); setOpen(true); }}>+ Invite member</Button>}
      </div>

      {actionErr && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{actionErr}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => {
          const isSelf = m.email === myEmail;
          const isSoleActiveOwner = m.role === "owner" && m.status === "active" && activeOwners <= 1;
          const suspendLocked = m.status === "active" && (isSelf || isSoleActiveOwner);
          return (
            <Card key={m.id} className="p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
                  {m.display_name?.[0]?.toUpperCase() ?? m.email?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink-900">
                    {m.display_name || m.email} {isSelf && <span className="font-normal text-ink-400">(you)</span>}
                  </div>
                  {m.display_name && m.display_name !== m.email && (
                    <div className="truncate text-xs text-ink-500">{m.email}</div>
                  )}
                </div>
                <span className="ml-auto"><Badge value={m.status} /></span>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {canManage ? (
                  <>
                    <Select
                      value={m.role} onChange={(e) => setRole(m.id, e.target.value)} className="flex-1"
                      disabled={isSoleActiveOwner}
                      title={isSoleActiveOwner ? "Promote another active owner first." : undefined}
                    >
                      <option value="owner">Owner</option><option value="admin">Administrator</option>
                      <option value="staff">Staff</option><option value="viewer">Viewer</option>
                    </Select>
                    <Button
                      variant="ghost" onClick={() => toggle(m)} disabled={suspendLocked}
                      title={isSelf ? "You can't suspend your own account." : isSoleActiveOwner ? "This workspace needs at least one active owner." : undefined}
                      className="whitespace-nowrap px-3 py-2 text-xs"
                    >
                      {m.status === "active" ? "Suspend" : "Restore"}
                    </Button>
                  </>
                ) : (
                  <span className="flex-1 text-sm capitalize text-ink-500">{m.role}</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Invite team member">
        <form onSubmit={invite} className="space-y-4">
          <Field
            label="Email" type="email" value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            required autoFocus
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name" value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} />
            <Field label="Last name" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} />
          </div>
          <Field label="Temporary password" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} minLength={8} />
          <p className="text-xs text-ink-400">
            Already have a Freightbase account? They'll be added with their existing login — name and password
            above are only used to create a brand-new account if this email isn't registered yet.
          </p>

          <Select label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="admin">Administrator</option><option value="staff">Staff</option><option value="viewer">Viewer</option>
          </Select>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Add to workspace"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
