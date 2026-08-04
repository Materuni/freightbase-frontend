"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { IconUsers } from "@/components/icons";

export default function Team() {
  const [members, setMembers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: "", username: "", password: "", role: "staff" });
  const [needsNewAccount, setNeedsNewAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get("/api/v1/auth/team/").then((r) => setMembers(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  function resetForm() {
    setF({ email: "", username: "", password: "", role: "staff" });
    setNeedsNewAccount(false);
    setErr(null);
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post("/api/v1/auth/team/", f);
      setOpen(false); resetForm(); load();
    } catch (e: any) {
      const d = e.response?.data;
      if (d?.needs_new_account) {
        // Existing account not found for this email — reveal the create-account fields.
        setNeedsNewAccount(true);
        setErr(Array.isArray(d.detail) ? d.detail[0] : d.detail);
      } else if (e.response?.status === 402) {
        setErr(d?.detail ?? "This plan's team-member limit has been reached. Upgrade to add more.");
      } else {
        setErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Invite failed");
      }
    } finally { setBusy(false); }
  }

  async function setRole(id: string, role: string) { await api.patch(`/api/v1/auth/team/${id}/`, { role }); load(); }
  async function toggle(m: any) { await api.patch(`/api/v1/auth/team/${m.id}/`, { status: m.status === "active" ? "suspended" : "active" }); load(); }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconUsers /></span> Team</h1>
          <p className="text-sm text-ink-500">Invite your staff into this workspace and manage their roles.</p>
        </div>
        <Button onClick={() => { resetForm(); setOpen(true); }}>+ Invite member</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <Card key={m.id} className="p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
                {m.username?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold text-ink-900">{m.username}</div>
                <div className="truncate text-xs text-ink-500">{m.email}</div>
              </div>
              <span className="ml-auto"><Badge value={m.status} /></span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Select value={m.role} onChange={(e) => setRole(m.id, e.target.value)} className="flex-1">
                <option value="owner">Owner</option><option value="admin">Administrator</option>
                <option value="staff">Staff</option><option value="viewer">Viewer</option>
              </Select>
              <Button variant="ghost" onClick={() => toggle(m)} className="whitespace-nowrap px-3 py-2 text-xs">
                {m.status === "active" ? "Suspend" : "Restore"}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Invite team member">
        <form onSubmit={invite} className="space-y-4">
          <Field
            label="Email" type="email" value={f.email}
            onChange={(e) => { setF({ ...f, email: e.target.value }); setNeedsNewAccount(false); }}
            required autoFocus
          />
          <p className="text-xs text-ink-400">
            Already have a Freightbase account? They'll be added straight away — no password needed.
          </p>

          {needsNewAccount && (
            <div className="space-y-3 rounded-xl border border-amber-100 bg-amber-50 p-3.5">
              <p className="text-xs font-medium text-amber-700">
                No account uses this email yet. Set a username and temporary password to create one.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required />
                <Field label="Temporary password" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={8} />
              </div>
            </div>
          )}

          <Select label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="admin">Administrator</option><option value="staff">Staff</option><option value="viewer">Viewer</option>
          </Select>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : needsNewAccount ? "Create account & invite" : "Add to workspace"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
