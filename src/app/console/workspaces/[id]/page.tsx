"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { consoleApi, apiError, day, relative, money, useCan } from "@/lib/console";
import { workspaceUrl } from "@/lib/tenant";
import { Button, Field, PageLoader, Select, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { DetailActions } from "@/components/DetailActions";
import { DatePicker } from "@/components/form/DatePicker";
import type { DetailActionItem } from "@/lib/detailActions";
import { maskAmountInput, formatAmountForAPI } from "@/lib/amountFormatting";
import { PageTitle, Panel, StatePill } from "@/components/console/bits";

interface Workspace {
  id: string; name: string; subdomain: string; status: string; schema_status: string;
  subscription_status: string | null; plan: string; plan_name: string; trial_started_at: string | null;
  trial_ends_at: string | null; current_period_end: string | null; created_at: string; users: number;
  last_active: string | null; contact_email: string; contact_phone: string; company_size: string;
  monthly_price?: string; currency?: string; last_payment_at?: string | null; domains: string[];
  members: { name: string; email: string; phone: string; role: string; archetype: string; status: string; last_login: string | null }[];
  features: { code: string; name: string; description: string; plan_default: boolean; override: boolean | null; note: string; enabled: boolean }[];
  usage: Record<string, number> | null;
  activity: { id: string; summary: string; actor: { name: string } | null; actor_role: string; created_at: string; details: Record<string, unknown> }[];
  payments?: { id: string; amount: string; currency: string; method_label: string; reference: string; paid_on: string; months: number; period_start: string | null; period_end: string | null; recorded_by: { name: string } | null }[];
}
interface Plan { code: string; name: string; monthly_price?: string; currency?: string }
type Dialog = "payment" | "trial" | "plan" | "suspend" | "reactivate" | "rebuild" | null;

const USAGE_LABEL: Record<string, string> = { clearance_files: "Clearance files", trips: "Trips", invoices: "Invoices", cash_requests: "Cash requests" };
const today = () => new Date().toISOString().slice(0, 10);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink-900">{children}</dd>
    </div>
  );
}

export default function ConsoleWorkspace() {
  const { id } = useParams<{ id: string }>();
  const can = {
    pay: useCan("record_payment"), trial: useCan("extend_trial"), plan: useCan("change_plan"),
    suspend: useCan("suspend"), rebuild: useCan("rebuild_schema"), feature: useCan("toggle_feature"),
  };
  const [w, setW] = useState<Workspace | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pay, setPay] = useState({ amount: "", currency: "TZS", method: "bank_transfer", reference: "", paid_on: today(), months: "1", notes: "" });
  const [trial, setTrial] = useState({ days: "14", reason: "" });
  const [plan, setPlan] = useState({ plan: "", reason: "" });
  const [reason, setReason] = useState("");

  const load = useCallback(() => {
    consoleApi.get(`/workspaces/${id}/`).then((r) => { setW(r.data); setError(null); })
      .catch((e) => setError(apiError(e, "Couldn't load this workspace.")));
  }, [id]);
  useEffect(() => { load(); consoleApi.get("/plans/").then((r) => setPlans(r.data)).catch(() => {}); }, [load]);

  if (error && !w) return <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>;
  if (!w) return <PageLoader />;

  async function act(action: string, body: object, done: string) {
    setBusy(true);
    setFormError(null);
    try {
      await consoleApi.post(`/workspaces/${id}/${action}/`, body);
      setDialog(null);
      setNotice(done);
      load();
    } catch (e) {
      setFormError(apiError(e, "That didn't work. Try again."));
    } finally {
      setBusy(false);
    }
  }
  function open(d: Dialog) {
    setFormError(null);
    setReason("");
    if (d === "payment") setPay((p) => ({ ...p, currency: w!.currency || "TZS", amount: w!.monthly_price ? maskAmountInput(String(Math.round(Number(w!.monthly_price))), w!.currency || "TZS") : "" }));
    if (d === "plan") setPlan({ plan: "", reason: "" });
    setDialog(d);
  }

  const onTrial = w.subscription_status === "trialing" || w.subscription_status === "limited";
  const primary: DetailActionItem[] = can.pay ? [{ id: "pay", label: "Record payment", onClick: () => open("payment") }] : [];
  const overflow: DetailActionItem[] = [
    ...(can.trial && onTrial ? [{ id: "trial", label: "Extend trial", onClick: () => open("trial") }] : []),
    ...(can.plan ? [{ id: "plan", label: "Change plan", onClick: () => open("plan") }] : []),
    ...(can.rebuild && w.schema_status !== "ready" ? [{ id: "rebuild", label: "Run setup again", onClick: () => open("rebuild") }] : []),
    ...(can.suspend && w.status !== "active" ? [{ id: "reactivate", label: "Reactivate workspace", onClick: () => open("reactivate") }] : []),
    ...(can.suspend && w.status === "active" ? [{ id: "suspend", label: "Suspend workspace", destructive: true, onClick: () => open("suspend") }] : []),
  ];

  return (
    <div className="space-y-6">
      <Link href="/workspaces" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800">← Workspaces</Link>
      <PageTitle
        title={w.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatePill w={w} />
            <a href={workspaceUrl(w.subdomain)} target="_blank" rel="noreferrer" className="text-brand-600 hover:text-brand-700">{w.subdomain}</a>
            <span>· signed up {day(w.created_at)}</span>
          </span>
        }
        actions={(primary.length || overflow.length) ? <DetailActions primary={primary} overflow={overflow} disabled={busy} /> : undefined}
      />
      {notice && <p role="status" className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{notice}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title="Subscription">
          <dl>
            <Row label="Plan">{w.plan_name}{w.monthly_price ? <span className="block text-xs font-normal text-ink-500">{money(w.monthly_price, w.currency)}/month</span> : null}</Row>
            <Row label="State"><StatePill w={w} /></Row>
            {w.trial_ends_at && onTrial && <Row label="Trial ends">{day(w.trial_ends_at)} <span className="text-xs font-normal text-ink-500">({relative(w.trial_ends_at).toLowerCase()})</span></Row>}
            {w.current_period_end && <Row label="Paid until">{day(w.current_period_end)}</Row>}
            {w.last_payment_at !== undefined && <Row label="Last payment">{w.last_payment_at ? day(w.last_payment_at) : "None yet"}</Row>}
          </dl>
        </Panel>
        <Panel title="Contact">
          <dl>
            <Row label="Email">{w.contact_email ? <a href={`mailto:${w.contact_email}`} className="text-brand-600">{w.contact_email}</a> : "—"}</Row>
            <Row label="Phone">{w.contact_phone ? <a href={`tel:${w.contact_phone}`} className="text-brand-600">{w.contact_phone}</a> : "—"}</Row>
            <Row label="Company size">{w.company_size || "—"}</Row>
            <Row label="Owner">{w.members.find((m) => m.role === "owner")?.name ?? "—"}</Row>
          </dl>
        </Panel>
        <Panel title="Usage" subtitle={`${w.users} active users · last active ${relative(w.last_active).toLowerCase()}`}>
          {w.usage ? (
            <dl>{Object.entries(w.usage).map(([k, v]) => <Row key={k} label={USAGE_LABEL[k] ?? k}>{v.toLocaleString()}</Row>)}</dl>
          ) : (
            <p className="text-sm text-ink-500">{w.schema_status === "ready" ? "Usage couldn't be read." : "Setup hasn't finished, so there's no data yet."}</p>
          )}
        </Panel>
      </div>

      <Panel title="Members" subtitle={`${w.members.length} people`} flush>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-ink-100 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr><th className="px-5 py-2.5">Name</th><th className="px-5 py-2.5">Role</th><th className="px-5 py-2.5">Status</th><th className="px-5 py-2.5">Last sign-in</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {w.members.map((m) => (
                <tr key={m.email}>
                  <td className="px-5 py-2.5"><span className="block font-medium text-ink-900">{m.name}</span><span className="block text-xs text-ink-500">{m.email}{m.phone ? ` · ${m.phone}` : ""}</span></td>
                  <td className="px-5 py-2.5 capitalize text-ink-700">{m.role}{m.archetype !== "none" ? ` · ${m.archetype}` : ""}</td>
                  <td className="px-5 py-2.5 capitalize text-ink-700">{m.status}</td>
                  <td className="px-5 py-2.5 text-ink-700">{relative(m.last_login)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Features" subtitle="What this workspace can use. Its plan sets the defaults; a switch here overrides them for this workspace only." flush>
          {w.features.length === 0 ? <p className="p-5 text-sm text-ink-500">No features are defined yet.</p> : (
            <ul className="divide-y divide-ink-100">
              {w.features.map((f) => (
                <li key={f.code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink-900">{f.name}</span>
                    <span className="block text-xs text-ink-500">
                      {f.override === null ? `Plan default: ${f.plan_default ? "on" : "off"}` : `Overridden: ${f.enabled ? "on" : "off"} (plan default ${f.plan_default ? "on" : "off"})`}
                      {f.note ? ` · ${f.note}` : ""}
                    </span>
                  </span>
                  {can.feature ? (
                    <select value={f.override === null ? "default" : f.override ? "on" : "off"} disabled={busy} aria-label={`${f.name} setting`}
                      onChange={(e) => act("features", { code: f.code, enabled: e.target.value === "default" ? null : e.target.value === "on" }, `${f.name} updated.`)}
                      className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs text-ink-700">
                      <option value="default">Plan default</option><option value="on">On</option><option value="off">Off</option>
                    </select>
                  ) : (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${f.enabled ? "bg-green-50 text-green-700" : "bg-ink-100 text-ink-600"}`}>{f.enabled ? "On" : "Off"}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Activity" subtitle="Console actions on this workspace" flush>
          {w.activity.length === 0 ? <p className="p-5 text-sm text-ink-500">Nothing yet.</p> : (
            <ul className="divide-y divide-ink-100">
              {w.activity.map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-sm text-ink-900">{a.summary}</p>
                  <p className="text-xs text-ink-500">{a.actor?.name ?? "From the server"}{a.actor_role ? ` (${a.actor_role})` : ""} · {new Date(a.created_at).toLocaleString("en-GB")}
                    {typeof a.details?.reason === "string" && a.details.reason ? ` · “${a.details.reason}”` : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {w.payments && (
        <Panel title="Payments" subtitle="Money this workspace paid for its subscription" flush>
          {w.payments.length === 0 ? <p className="p-5 text-sm text-ink-500">No payments recorded yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-ink-100 bg-ink-50 text-left text-xs font-medium text-ink-500">
                  <tr><th className="px-5 py-2.5">Paid on</th><th className="px-5 py-2.5 text-right">Amount</th><th className="px-5 py-2.5">Method</th><th className="px-5 py-2.5">Covers</th><th className="px-5 py-2.5">Recorded by</th></tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {w.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-2.5 text-ink-700">{day(p.paid_on)}</td>
                      <td className="px-5 py-2.5 text-right font-semibold tabular-nums text-ink-900">{money(p.amount, p.currency)}</td>
                      <td className="px-5 py-2.5 text-ink-700">{p.method_label}{p.reference ? <span className="block text-xs text-ink-500">{p.reference}</span> : null}</td>
                      <td className="px-5 py-2.5 text-ink-700">{p.months} month{p.months === 1 ? "" : "s"}<span className="block text-xs text-ink-500">{day(p.period_start)} – {day(p.period_end)}</span></td>
                      <td className="px-5 py-2.5 text-ink-700">{p.recorded_by?.name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {/* ── dialogs ── */}
      <Modal open={dialog === "payment"} onClose={() => !busy && setDialog(null)} title="Record payment" subtitle={`Money ${w.name} paid for its subscription. The paid period is extended by the months it covers.`}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Amount received" required inputMode="decimal" value={pay.amount} onChange={(e) => setPay((p) => ({ ...p, amount: maskAmountInput(e.target.value, p.currency) }))} />
          <Select label="Currency" value={pay.currency} onChange={(e) => setPay((p) => ({ ...p, currency: e.target.value }))}>
            <option value="TZS">TZS</option><option value="USD">USD</option>
          </Select>
          <Select label="How it was paid" value={pay.method} onChange={(e) => setPay((p) => ({ ...p, method: e.target.value }))}>
            <option value="bank_transfer">Bank transfer</option><option value="mobile_money">Mobile money</option>
            <option value="cash">Cash</option><option value="card">Card</option><option value="other">Other</option>
          </Select>
          <Field label="Bank reference" placeholder="e.g. CRDB transaction ref" value={pay.reference} onChange={(e) => setPay((p) => ({ ...p, reference: e.target.value }))} />
          <DatePicker id="pay_on" label="Paid on" value={pay.paid_on} maxDate={today()} onValueChange={(v) => setPay((p) => ({ ...p, paid_on: v }))} />
          <Select label="Covers" value={pay.months} onChange={(e) => setPay((p) => ({ ...p, months: e.target.value }))}>
            {[1, 2, 3, 6, 12].map((m) => <option key={m} value={String(m)}>{m} month{m === 1 ? "" : "s"}</option>)}
          </Select>
        </div>
        <div className="mt-3"><TextArea label="Notes (optional)" rows={2} value={pay.notes} onChange={(e) => setPay((p) => ({ ...p, notes: e.target.value }))} /></div>
        {formError && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => act("payments", { ...pay, amount: formatAmountForAPI(pay.amount), months: Number(pay.months) }, "Payment recorded and subscription extended.")}>Record payment</Button>
        </ModalActions>
      </Modal>

      <Modal open={dialog === "trial"} onClose={() => !busy && setDialog(null)} size="sm" title="Extend trial" subtitle={w.trial_ends_at ? `The trial now ends ${day(w.trial_ends_at)}.` : undefined}>
        <div className="space-y-3">
          <Select label="Extend by" value={trial.days} onChange={(e) => setTrial((t) => ({ ...t, days: e.target.value }))}>
            {[3, 7, 14, 30].map((d) => <option key={d} value={String(d)}>{d} days</option>)}
          </Select>
          <TextArea label="Reason" rows={2} placeholder="e.g. Waiting for their accountant to try it" value={trial.reason} onChange={(e) => setTrial((t) => ({ ...t, reason: e.target.value }))} />
        </div>
        {formError && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => act("extend-trial", { days: Number(trial.days), reason: trial.reason }, `Trial extended by ${trial.days} days.`)}>Extend trial</Button>
        </ModalActions>
      </Modal>

      <Modal open={dialog === "plan"} onClose={() => !busy && setDialog(null)} size="sm" title="Change plan" subtitle={`Now on ${w.plan_name}.`}>
        <div className="space-y-3">
          <Select label="New plan" value={plan.plan} onChange={(e) => setPlan((p) => ({ ...p, plan: e.target.value }))}>
            <option value="">Choose a plan</option>
            {plans.filter((p) => p.code !== w.plan).map((p) => <option key={p.code} value={p.code}>{p.name}{p.monthly_price ? ` · ${money(p.monthly_price, p.currency)}/month` : ""}</option>)}
          </Select>
          <TextArea label="Reason" rows={2} value={plan.reason} onChange={(e) => setPlan((p) => ({ ...p, reason: e.target.value }))} />
        </div>
        {formError && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
          <Button loading={busy} disabled={!plan.plan} onClick={() => act("change-plan", plan, "Plan changed.")}>Change plan</Button>
        </ModalActions>
      </Modal>

      <Modal open={dialog === "suspend" || dialog === "reactivate"} onClose={() => !busy && setDialog(null)} size="sm" tone={dialog === "suspend" ? "danger" : undefined}
        title={dialog === "suspend" ? "Suspend workspace" : "Reactivate workspace"}
        subtitle={dialog === "suspend" ? "Members can't sign in or use the workspace until it's reactivated. Their data is kept." : "Members can sign in and work again."}>
        <TextArea label={dialog === "suspend" ? "Reason" : "Note (optional)"} required={dialog === "suspend"} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        {formError && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant={dialog === "suspend" ? "danger" : "primary"} loading={busy}
            onClick={() => act(dialog === "suspend" ? "suspend" : "reactivate", { reason }, dialog === "suspend" ? "Workspace suspended." : "Workspace reactivated.")}>
            {dialog === "suspend" ? "Suspend" : "Reactivate"}
          </Button>
        </ModalActions>
      </Modal>

      <Modal open={dialog === "rebuild"} onClose={() => !busy && setDialog(null)} size="sm" title="Run setup again"
        subtitle="Builds this workspace's database again. It runs in the background and takes a few minutes.">
        {formError && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{formError}</p>}
        <ModalActions>
          <Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button>
          <Button loading={busy} onClick={() => act("rebuild", {}, "Setup queued. Refresh in a few minutes.")}>Run setup</Button>
        </ModalActions>
      </Modal>
    </div>
  );
}
