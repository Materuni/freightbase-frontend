"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { consoleApi, apiError, day, relative, useCan } from "@/lib/console";
import { Button, Card, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { Pagination } from "@/components/Pagination";
import { CopyField, ErrorNote, PageTitle, RolePill } from "@/components/console/bits";

interface Person {
  id: string; name: string; email: string; phone: string; is_active: boolean; last_login: string | null;
  date_joined: string; platform_role: string;
  workspaces: { id: string; name: string; role: string; role_label: string; status: string; workspace_status: string }[];
}
type Dialog = { kind: "deactivate" | "reactivate" | "reset"; person: Person } | null;
const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";
const ROLE_LABEL: Record<string, string> = { founder: "Founder", finance: "Finance", sales: "Sales", support: "Support" };

export default function ConsolePeople() {
  const canManage = useCan("manage_users");
  const [rows, setRows] = useState<Person[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState("");
  const [link, setLink] = useState<{ link: string; emailed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    consoleApi.get("/users/", { params: { search: search.trim() || undefined, state: state || undefined, page, page_size: pageSize } })
      .then((r) => { setRows(r.data.results ?? []); setCount(r.data.count ?? 0); setError(null); })
      .catch((e) => setError(apiError(e, "Couldn't load people.")))
      .finally(() => setLoading(false));
  }, [search, state, page, pageSize]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  function open(kind: "deactivate" | "reactivate" | "reset", person: Person) {
    setDialog({ kind, person }); setReason(""); setLink(null); setFormError(null);
  }

  async function act() {
    if (!dialog) return;
    const { kind, person } = dialog;
    setBusy(true); setFormError(null);
    try {
      const { data } = await consoleApi.post(`/users/${person.id}/${kind === "reset" ? "reset-link" : kind}/`, kind === "deactivate" ? { reason } : {});
      if (kind === "reset") { setLink(data); }
      else { setDialog(null); setNotice(`${person.name} ${kind === "deactivate" ? "deactivated and signed out everywhere" : "can sign in again"}.`); load(); }
    } catch (e) { setFormError(apiError(e, "That didn't work. Try again.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <PageTitle title="People" subtitle="Everyone with a Shehena account, across all workspaces." />
      {notice && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 px-4 py-3">
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, phone or workspace…"
            className="h-9 w-80 max-w-full rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm outline-none focus:border-brand-500 focus:bg-white" />
          <div className="flex rounded-lg border border-ink-200 p-0.5 text-xs font-semibold">
            {[["", "All"], ["active", "Active"], ["inactive", "Deactivated"]].map(([v, l]) => (
              <button key={v} type="button" onClick={() => { setState(v); setPage(1); }}
                className={`rounded-md px-2.5 py-1.5 ${state === v ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:text-ink-800"}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="p-4 empty:hidden"><ErrorNote>{error}</ErrorNote></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="border-b border-ink-200 bg-ink-50">
              <tr><th className={th}>Person</th><th className={th}>Workspaces</th><th className={th}>Last signed in</th><th className={th}>Joined</th>{canManage && <th className={th} />}</tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-400">No one matches.</td></tr>}
              {rows.map((p) => (
                <tr key={p.id} className={`align-top hover:bg-ink-50/60 ${p.is_active ? "" : "opacity-70"}`}>
                  <td className="px-4 py-3">
                    <p className="flex items-center gap-2 font-semibold text-ink-900">
                      {p.name}
                      {!p.is_active && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">Deactivated</span>}
                      {p.platform_role && <RolePill role={p.platform_role} label={ROLE_LABEL[p.platform_role] ?? p.platform_role} />}
                    </p>
                    <p className="text-xs text-ink-500">{p.email}{p.phone ? ` · ${p.phone}` : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    {p.workspaces.length === 0 ? <span className="text-ink-400">None</span> : (
                      <ul className="space-y-0.5">
                        {p.workspaces.map((w) => (
                          <li key={w.id} className="text-ink-700">
                            <Link href={`/workspaces/${w.id}`} className="font-medium text-ink-900 hover:text-brand-600">{w.name}</Link>
                            <span className="text-xs text-ink-500"> · {w.role_label}{w.status !== "active" ? ` (${w.status})` : ""}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-600">{relative(p.last_login)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-600">{day(p.date_joined)}</td>
                  {canManage && (
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {p.is_active ? (
                        <>
                          <button type="button" onClick={() => open("reset", p)} className="mr-3 text-sm font-medium text-brand-600 hover:text-brand-700">Reset password</button>
                          <button type="button" onClick={() => open("deactivate", p)} className="text-sm font-medium text-error-600 hover:text-error-700">Deactivate</button>
                        </>
                      ) : <button type="button" onClick={() => open("reactivate", p)} className="text-sm font-medium text-brand-600 hover:text-brand-700">Reactivate</button>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>

      <Modal open={!!dialog} onClose={() => !busy && setDialog(null)} size="sm" tone={dialog?.kind === "deactivate" ? "danger" : undefined}
        title={dialog?.kind === "deactivate" ? `Deactivate ${dialog.person.name}` : dialog?.kind === "reactivate" ? `Reactivate ${dialog.person.name}` : `Reset password for ${dialog?.person.name}`}
        subtitle={dialog?.kind === "deactivate" ? "They're signed out everywhere and can't sign in to any workspace until reactivated. Their work stays."
          : dialog?.kind === "reactivate" ? "They can sign in again with their current password."
          : "Makes a link to set a new password. It works once and expires in a few days."}>
        {dialog?.kind === "deactivate" && <TextArea label="Reason" required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />}
        {link && (
          <div className="space-y-2">
            <CopyField label="Reset link" value={link.link} />
            <p className="text-xs text-ink-500">{link.emailed ? `Also emailed to ${dialog?.person.email}.` : "Email isn't set up — send them this link yourself."}</p>
          </div>
        )}
        <div className="mt-3"><ErrorNote>{formError}</ErrorNote></div>
        <ModalActions>
          {link ? <Button onClick={() => setDialog(null)}>Done</Button> : (
            <>
              <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant={dialog?.kind === "deactivate" ? "danger" : "primary"} loading={busy} disabled={dialog?.kind === "deactivate" && !reason.trim()} onClick={act}>
                {dialog?.kind === "deactivate" ? "Deactivate" : dialog?.kind === "reactivate" ? "Reactivate" : "Make reset link"}
              </Button>
            </>
          )}
        </ModalActions>
      </Modal>
    </div>
  );
}
