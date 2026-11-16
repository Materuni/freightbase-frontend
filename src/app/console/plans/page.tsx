"use client";
import { useCallback, useEffect, useState } from "react";
import { consoleApi, apiError, money } from "@/lib/console";
import { Button, Field, PageLoader, Select, TextArea } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { maskAmountInput, formatAmountForAPI } from "@/lib/amountFormatting";
import { ErrorNote, PageTitle, Panel } from "@/components/console/bits";

interface Plan {
  code: string; name: string; description: string; monthly_price: string; currency: string; user_cap: number | null;
  is_featured: boolean; sort_order: number; status: string; workspaces: number;
  features: { code: string; name: string; included: boolean }[];
}
const blank = { name: "", code: "", description: "", monthly_price: "", currency: "TZS", user_cap: "", sort_order: "0", is_featured: false };

export default function ConsolePlans() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [trial, setTrial] = useState({ saved: 14, value: "14" });
  const [bank, setBank] = useState({ saved: "", value: "" });
  const [online, setOnline] = useState({ on: false, provider: "" });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    consoleApi.get("/plans/manage/").then((r) => {
      setPlans(r.data.plans);
      setTrial({ saved: r.data.trial_duration_days, value: String(r.data.trial_duration_days) });
      setBank({ saved: r.data.bank_instructions ?? "", value: r.data.bank_instructions ?? "" });
      setOnline({ on: !!r.data.online_payments, provider: r.data.payment_provider ?? "" });
      setError(null);
    }).catch((e) => setError(apiError(e, "Couldn't load plans.")));
  }, []);
  useEffect(load, [load]);

  function openEdit(p: Plan | "new") {
    setFormError(null);
    setEditing(p);
    setForm(p === "new" ? blank : {
      name: p.name, code: p.code, description: p.description, currency: p.currency,
      monthly_price: maskAmountInput(String(Math.round(Number(p.monthly_price))), p.currency),
      user_cap: p.user_cap == null ? "" : String(p.user_cap), sort_order: String(p.sort_order), is_featured: p.is_featured,
    });
  }

  async function quick(fn: () => Promise<unknown>, done: string) {
    setError(null); setNotice(null);
    try { await fn(); setNotice(done); } catch (e) { setError(apiError(e, "That didn't work. Try again.")); }
    load();
  }

  async function save() {
    setBusy(true); setFormError(null);
    const body = {
      name: form.name, description: form.description, currency: form.currency,
      monthly_price: formatAmountForAPI(form.monthly_price), user_cap: form.user_cap.trim() || null,
      sort_order: Number(form.sort_order) || 0, is_featured: form.is_featured,
      ...(editing === "new" ? { code: form.code } : {}),
    };
    try {
      if (editing === "new") await consoleApi.post("/plans/manage/", body);
      else await consoleApi.patch(`/plans/manage/${(editing as Plan).code}/`, body);
      setEditing(null); setNotice(editing === "new" ? `Plan ${form.name} created.` : `Plan ${form.name} saved.`); load();
    } catch (e) { setFormError(apiError(e, "Couldn't save the plan.")); }
    finally { setBusy(false); }
  }

  if (!plans) return error ? <ErrorNote>{error}</ErrorNote> : <PageLoader />;
  const live = plans.filter((p) => p.status === "active");
  const archived = plans.filter((p) => p.status !== "active");

  return (
    <div className="space-y-6">
      <PageTitle title="Plans & prices" subtitle="What new and existing workspaces pay, and what each plan includes. Changes show on the pricing page straight away."
        actions={<Button plus onClick={() => openEdit("new")}>New plan</Button>} />
      <ErrorNote>{error}</ErrorNote>
      {notice && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <Panel title="Free trial" subtitle="How long new workspaces try Shehena before paying. Existing trials keep their end date.">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40"><Field label="Days" type="number" min={1} max={90} value={trial.value} onChange={(e) => setTrial((t) => ({ ...t, value: e.target.value }))} /></div>
          <Button variant="secondary" disabled={Number(trial.value) === trial.saved}
            onClick={() => quick(() => consoleApi.patch("/settings/trial/", { trial_duration_days: Number(trial.value) }), `New workspaces now get a ${trial.value}-day trial.`)}>
            Save
          </Button>
        </div>
      </Panel>

      <Panel title="How workspaces pay"
        subtitle={online.on ? `Online payment is on (${online.provider}). These bank details are shown too.` : "Online payment is off (set PAYMENT_PROVIDER on the server). Workspaces see these details on their Billing page."}>
        <TextArea label="Bank transfer / mobile money details" rows={4} placeholder={"Bank: CRDB\nAccount name: Shehena Ltd\nAccount number: …\nM-Pesa Lipa number: …"}
          value={bank.value} onChange={(e) => setBank((b) => ({ ...b, value: e.target.value }))} />
        <div className="mt-3">
          <Button variant="secondary" disabled={bank.value === bank.saved}
            onClick={() => quick(() => consoleApi.patch("/settings/payments/", { bank_instructions: bank.value }), "Payment details saved.")}>Save</Button>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {live.map((p) => (
          <section key={p.code} className={`flex flex-col rounded-xl border bg-white ${p.is_featured ? "border-brand-300 ring-1 ring-brand-200" : "border-ink-200"}`}>
            <div className="border-b border-ink-100 px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
                    {p.name}
                    {p.is_featured && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Most popular</span>}
                  </h2>
                  <p className="text-xs text-ink-400">{p.code}</p>
                </div>
                <button type="button" onClick={() => openEdit(p)} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Edit</button>
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-ink-900">{money(p.monthly_price, p.currency)}<span className="text-sm font-medium text-ink-500"> / month</span></p>
              <p className="mt-1 text-sm text-ink-600">{p.user_cap == null ? "Unlimited users" : `Up to ${p.user_cap} users`} · {p.workspaces} workspace{p.workspaces === 1 ? "" : "s"}</p>
              {p.description && <p className="mt-1 text-xs text-ink-500">{p.description}</p>}
            </div>
            <ul className="flex-1 space-y-1 px-5 py-3">
              {p.features.map((f) => (
                <li key={f.code}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-md py-1 text-sm text-ink-700 hover:text-ink-900">
                    <input type="checkbox" checked={f.included} className="h-4 w-4 accent-brand-600"
                      onChange={(e) => quick(() => consoleApi.post(`/plans/manage/${p.code}/features/`, { code: f.code, included: e.target.checked }),
                        `${p.name}: ${f.name} ${e.target.checked ? "included" : "removed"}.`)} />
                    {f.name}
                  </label>
                </li>
              ))}
              {p.features.length === 0 && <li className="text-sm text-ink-400">No features registered yet.</li>}
            </ul>
            <div className="border-t border-ink-100 px-5 py-3 text-right">
              <button type="button" disabled={p.workspaces > 0} title={p.workspaces > 0 ? "Move its workspaces to another plan first" : undefined}
                onClick={() => quick(() => consoleApi.post(`/plans/manage/${p.code}/archive/`), `${p.name} archived. It's hidden from the pricing page.`)}
                className="text-sm font-medium text-ink-500 hover:text-error-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-500">
                Archive plan
              </button>
            </div>
          </section>
        ))}
      </div>

      {archived.length > 0 && (
        <Panel title="Archived plans" subtitle="Hidden from the pricing page and from plan changes." flush>
          <ul className="divide-y divide-ink-100">
            {archived.map((p) => (
              <li key={p.code} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span><span className="font-semibold text-ink-900">{p.name}</span> <span className="text-ink-500">· {money(p.monthly_price, p.currency)} / month</span></span>
                <Button variant="secondary" onClick={() => quick(() => consoleApi.post(`/plans/manage/${p.code}/restore/`), `${p.name} restored.`)}>Restore</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Modal open={!!editing} onClose={() => !busy && setEditing(null)} title={editing === "new" ? "New plan" : `Edit ${form.name || "plan"}`}
        subtitle={editing !== "new" && editing && editing.workspaces > 0 ? `${editing.workspaces} workspace${editing.workspaces === 1 ? " is" : "s are"} on this plan. A new price applies from their next payment.` : undefined}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          {editing === "new"
            ? <Field label="Code" hint="Made from the name if left blank." placeholder="e.g. growth" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
            : <Field label="Code" value={form.code} disabled hint="Codes don't change." />}
          <div className="sm:col-span-2"><Field label="Short description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
          <Field label="Price per month" required inputMode="decimal" value={form.monthly_price} onChange={(e) => setForm((f) => ({ ...f, monthly_price: maskAmountInput(e.target.value, f.currency) }))} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
            <option value="TZS">TZS</option><option value="USD">USD</option>
          </Select>
          <Field label="User limit" inputMode="numeric" placeholder="Unlimited" hint="Leave blank for unlimited." value={form.user_cap} onChange={(e) => setForm((f) => ({ ...f, user_cap: e.target.value.replace(/\D/g, "") }))} />
          <Field label="Order on pricing page" type="number" min={0} value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))} />
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700 sm:col-span-2">
            <input type="checkbox" checked={form.is_featured} className="h-4 w-4 accent-brand-600" onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))} />
            Show as “Most popular”
          </label>
        </div>
        <div className="mt-3"><ErrorNote>{formError}</ErrorNote></div>
        <ModalActions>
          <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
          <Button loading={busy} disabled={!form.name.trim() || !form.monthly_price} onClick={save}>{editing === "new" ? "Create plan" : "Save"}</Button>
        </ModalActions>
      </Modal>
    </div>
  );
}
