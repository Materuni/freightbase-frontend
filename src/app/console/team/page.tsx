"use client";
import { useCallback, useEffect, useState } from "react";
import { consoleApi, apiError, day, relative } from "@/lib/console";
import { Button, Card, Field, PageLoader, Select } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { CopyField, ErrorNote, PageTitle, RolePill } from "@/components/console/bits";

interface Member { id: string; name: string; email: string; role: string; role_label: string; is_active: boolean; last_login: string | null; is_you: boolean }
interface Invite { id: string; email: string; name: string; role: string; role_label: string; invited_by: { name: string } | null; created_at: string; expires_at: string }
interface Sent extends Invite { link: string; code: string; emailed: boolean }
interface Team { members: Member[]; invites: Invite[]; roles: { code: string; label: string }[] }

const ROLE_HINT: Record<string, string> = {
  founder: "Everything, including plans, prices and this team.",
  finance: "Records payments, sees money, changes plans, suspends.",
  sales: "Sees workspaces and money, extends trials, changes plans.",
  support: "Helps people: finds users, resets passwords, re-runs setup.",
};
const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";

export default function ConsoleTeam() {
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [form, setForm] = useState({ email: "", name: "", role: "support" });
  const [sent, setSent] = useState<Sent | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    consoleApi.get("/team/").then((r) => { setTeam(r.data); setError(null); })
      .catch((e) => setError(apiError(e, "Couldn't load the team.")));
  }, []);
  useEffect(load, [load]);

  async function run(fn: () => Promise<unknown>, done: string | null) {
    setBusy(true); setFormError(null);
    setError(null); setNotice(null);
    try { await fn(); if (done) setNotice(done); load(); return true; }
    catch (e) {
      const msg = apiError(e, "That didn't work. Try again.");
      if (removing) setFormError(msg); else setError(msg);
      load(); // e.g. put a role picker back where it was
      return false;
    }
    finally { setBusy(false); }
  }

  async function invite() {
    setBusy(true); setFormError(null);
    try {
      const { data } = await consoleApi.post("/team/invites/", form);
      setInviting(false); setSent(data); setForm({ email: "", name: "", role: "support" }); load();
    } catch (e) { setFormError(apiError(e, "Couldn't send the invitation.")); }
    finally { setBusy(false); }
  }

  async function resend(i: Invite) {
    setBusy(true);
    try { const { data } = await consoleApi.post(`/team/invites/${i.id}/resend/`); setSent(data); load(); }
    catch (e) { setError(apiError(e, "Couldn't resend.")); }
    finally { setBusy(false); }
  }

  if (!team) return error ? <ErrorNote>{error}</ErrorNote> : <PageLoader />;

  return (
    <div className="space-y-6">
      <PageTitle title="Console team" subtitle="Who can open this console and what each person may do."
        actions={<Button plus onClick={() => { setFormError(null); setInviting(true); }}>Invite someone</Button>} />
      <ErrorNote>{error}</ErrorNote>
      {notice && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-ink-200 bg-ink-50">
              <tr><th className={th}>Person</th><th className={th}>Role</th><th className={th}>Last signed in</th><th className={`${th} text-right`} /></tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {team.members.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink-900">{m.name}{m.is_you && <span className="ml-1.5 text-xs font-normal text-ink-400">(you)</span>}</p>
                    <p className="text-xs text-ink-500">{m.email}</p>
                  </td>
                  <td className="w-56 px-4 py-2">
                    {m.is_you ? <RolePill role={m.role} label={m.role_label} /> : (
                      <Select dense aria-label={`Role of ${m.name}`} value={m.role} disabled={busy}
                        onChange={(e) => run(() => consoleApi.patch(`/team/${m.id}/`, { role: e.target.value }), `${m.name} is now ${team.roles.find((r) => r.code === e.target.value)?.label}.`)}>
                        {team.roles.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
                      </Select>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-600">{relative(m.last_login)}</td>
                  <td className="px-4 py-3 text-right">
                    {!m.is_you && <button type="button" onClick={() => { setFormError(null); setRemoving(m); }} className="text-sm font-medium text-error-600 hover:text-error-700">Remove</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-ink-100 px-5 py-3.5">
          <h2 className="text-base font-semibold text-ink-900">Waiting to join</h2>
          <p className="text-xs text-ink-500">Invitations last 7 days. Sending again makes a new link and code.</p>
        </div>
        {team.invites.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-400">No open invitations.</p> : (
          <ul className="divide-y divide-ink-100">
            {team.invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{i.name || i.email}</p>
                  <p className="text-xs text-ink-500">{i.name ? `${i.email} · ` : ""}invited {day(i.created_at)}{i.invited_by ? ` by ${i.invited_by.name}` : ""} · expires {relative(i.expires_at).toLowerCase()}</p>
                </div>
                <RolePill role={i.role} label={i.role_label} />
                <Button variant="secondary" disabled={busy} onClick={() => resend(i)}>Send again</Button>
                <Button variant="ghost" disabled={busy} onClick={() => run(() => consoleApi.post(`/team/invites/${i.id}/revoke/`), `Invitation for ${i.email} withdrawn.`)}>Withdraw</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={inviting} onClose={() => !busy && setInviting(false)} size="sm" title="Invite to the console"
        subtitle="They get an email with a link and a 6-digit code, and set up their own sign-in.">
        <div className="space-y-3">
          <Field label="Email" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          <Field label="Name (optional)" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Select label="Role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
            {team.roles.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
          </Select>
          <p className="text-xs text-ink-500">{ROLE_HINT[form.role]}</p>
          <ErrorNote>{formError}</ErrorNote>
        </div>
        <ModalActions>
          <Button variant="ghost" onClick={() => setInviting(false)}>Cancel</Button>
          <Button loading={busy} disabled={!form.email.includes("@")} onClick={invite}>Send invitation</Button>
        </ModalActions>
      </Modal>

      <Modal open={!!sent} onClose={() => setSent(null)} size="sm" title="Invitation ready"
        subtitle={sent?.emailed ? `Emailed to ${sent.email}. You can also pass these on yourself.` : `Email isn't set up, so send ${sent?.email} the link or the code yourself (WhatsApp, SMS…).`}>
        {sent && (
          <div className="space-y-3">
            <CopyField label="Link" value={sent.link} />
            <CopyField label="Or the code (with their email, on the console's sign-in page)" value={sent.code} mono />
            <p className="text-xs text-ink-500">Shown once only. Expires {day(sent.expires_at)}.</p>
          </div>
        )}
        <ModalActions><Button onClick={() => setSent(null)}>Done</Button></ModalActions>
      </Modal>

      <Modal open={!!removing} onClose={() => !busy && setRemoving(null)} size="sm" tone="danger" title="Remove from the console"
        subtitle={removing ? `${removing.name} won't be able to open the console. Their Shehena account and any workspaces stay.` : undefined}>
        <ErrorNote>{formError}</ErrorNote>
        <ModalActions>
          <Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={async () => {
            if (removing && await run(() => consoleApi.delete(`/team/${removing.id}/`), `${removing.name} removed from the console.`)) setRemoving(null);
          }}>Remove</Button>
        </ModalActions>
      </Modal>
    </div>
  );
}
