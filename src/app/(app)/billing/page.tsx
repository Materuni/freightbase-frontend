"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Card, Badge, Button, Field, Select } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { IconCard, IconCheck, IconClock, IconUsers } from "@/components/icons";

interface Plan {
  id: string; code: string; name: string; description: string;
  monthly_price: string; currency: string; user_cap: number | null; is_featured: boolean;
}
interface Entitlement { code: string; name: string; description: string; enabled: boolean }
interface PaymentOptions {
  online: boolean; provider: string; provider_label: string; months: number[]; bank_instructions: string;
  flow: "push" | "redirect" | ""; needs_phone: boolean; networks: string[];
}
interface Subscription {
  id: string; plan: Plan; status: string; is_trial: boolean; is_paid: boolean;
  trial_started_at: string | null; trial_ends_at: string | null; current_period_end: string | null;
  payment_method: string; last_payment_at: string | null; seats_used: number; entitlements: Entitlement[];
  next_plan: { code: string; name: string } | null; next_plan_at: string | null; payment_options: PaymentOptions;
}
interface Checkout {
  id: string; plan: { code: string; name: string }; months: number; amount: string; currency: string; status: string;
  redirect_url: string; instructions: string; failure_reason: string; paid_until: string | null;
  provider: string; provider_reference: string; phone: string;
}
interface Payment {
  id: string; paid_on: string; amount: string; currency: string; method: string; reference: string;
  months: number; period_start: string | null; period_end: string | null; via: string;
}

const fmt = (amount: string | number, currency: string) =>
  `${currency} ${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: currency === "USD" ? 2 : 0 })}`;
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
const errorOf = (e: unknown, fallback: string) =>
  ((e as { response?: { data?: { detail?: string } } })?.response?.data?.detail) ?? fallback;

function daysLeft(iso: string | null) {
  if (!iso) return null;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));
}

function BillingPage() {
  const router = useRouter();
  const returned = useSearchParams().get("checkout");
  const [sub, setSub] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [history, setHistory] = useState<Payment[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [paying, setPaying] = useState<Plan | null>(null);
  const [months, setMonths] = useState("1");
  const [phone, setPhone] = useState("");
  const [network, setNetwork] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [poke, setPoke] = useState(0);
  const [busy, setBusy] = useState(false);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [tracking, setTracking] = useState<Checkout | null>(null);

  const load = useCallback(() => {
    api.get("/api/v1/billing/subscription/").then((r) => setSub(r.data)).catch(() => setSub(null));
    api.get("/api/v1/billing/payments/").then((r) => setHistory(apiList(r.data))).catch(() => setHistory([]));
  }, []);
  useEffect(() => {
    load();
    api.get("/api/v1/plans/").then((r) => setPlans(apiList(r.data))).catch(() => setPlans([]));
  }, [load]);

  // Back from the payment page: follow the checkout until the provider confirms.
  useEffect(() => {
    if (!returned) return;
    let stop = false;
    let tries = 0;
    const poll = async () => {
      try {
        const { data } = await api.get<Checkout>(`/api/v1/billing/checkouts/${returned}/`);
        if (stop) return;
        setTracking(data);
        if (data.status === "paid") { load(); return; }
        if (data.status !== "pending") return;
      } catch { if (stop) return; }
      if (++tries < 60) setTimeout(poll, 3000);
    };
    poll();
    return () => { stop = true; };
  }, [returned, load, poke]);

  // Sandbox only: play the payer's phone.
  async function simulate(outcome: "paid" | "failed") {
    if (!tracking) return;
    setSimulating(true);
    try { await api.post("/api/v1/billing/sandbox/complete/", { reference: tracking.provider_reference, outcome }); }
    catch { setErr("The sandbox is off on this server."); }
    finally { setSimulating(false); setPoke((n) => n + 1); }
  }

  async function trySwitch(code: string) {
    setSwitching(code); setErr(null); setMsg(null);
    try {
      const { data } = await api.post("/api/v1/billing/change-plan/", { plan_code: code });
      setSub(data); setMsg(`Your trial is now on the ${data.plan.name} plan.`);
    } catch (e) { setErr(errorOf(e, "Couldn't change plan.")); }
    finally { setSwitching(null); }
  }

  function openPay(p: Plan) {
    if (!sub?.payment_options.online) { setBankOpen(true); return; }
    setPaying(p); setMonths(String(sub.payment_options.months[0] ?? 1)); setPayErr(null);
    setNetwork((n) => n || sub.payment_options.networks[0] || "");
  }

  async function pay() {
    if (!paying) return;
    setBusy(true); setPayErr(null);
    try {
      const { data } = await api.post<Checkout>("/api/v1/billing/checkouts/", { plan_code: paying.code, months: Number(months), phone, network });
      // Close the dialog first: an open, edited dialog asks "Leave site?".
      setPaying(null); setBusy(false);
      if (data.redirect_url) { setTimeout(() => { window.location.href = data.redirect_url; }, 0); return; }
      setTracking(data);
      router.replace(`/billing?checkout=${data.id}`);
    } catch (e) { setPayErr(errorOf(e, "Couldn't start the payment.")); setBusy(false); }
  }

  if (!sub) return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink-900">Billing</h1>
      <Card className="p-6 text-sm text-ink-500">No subscription found for this workspace.</Card>
    </div>
  );

  const opts = sub.payment_options;
  const trialDays = sub.is_trial ? daysLeft(sub.trial_ends_at) : null;
  const cap = sub.plan.user_cap;
  const seatPct = cap ? Math.min(100, Math.round((sub.seats_used / cap) * 100)) : 0;
  const total = paying ? Number(paying.monthly_price) * Number(months) : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconCard /></span> Billing</h1>
        <p className="text-sm text-ink-500">Your plan, what you've paid and paying for the next months.</p>
      </div>

      {tracking && (
        <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
          tracking.status === "paid" ? "border-success-100 bg-success-50 text-success-700"
            : tracking.status === "pending" ? "border-brand-100 bg-brand-50 text-brand-700" : "border-error-100 bg-error-50 text-error-700"}`}>
          {tracking.status === "paid" && <>Payment received: {fmt(tracking.amount, tracking.currency)} for {tracking.plan.name}. Paid until <strong>{date(tracking.paid_until)}</strong>.</>}
          {tracking.status === "pending" && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand-300 border-t-brand-700" />
              <span className="min-w-0 flex-1">
                <strong>Check your phone.</strong> {tracking.instructions || `Approve ${fmt(tracking.amount, tracking.currency)} with your PIN.`} This page updates by itself.
              </span>
              {tracking.provider === "sandbox" && (
                <span className="flex gap-2">
                  <Button variant="secondary" disabled={simulating} onClick={() => simulate("failed")}>Decline (test)</Button>
                  <Button disabled={simulating} onClick={() => simulate("paid")}>Approve (test)</Button>
                </span>
              )}
            </div>
          )}
          {tracking.status === "failed" && <>The payment didn't go through{tracking.failure_reason ? `: ${tracking.failure_reason}` : "."} Nothing was charged here — you can try again.</>}
          {tracking.status === "expired" && <>This payment wasn't completed in time. You can start a new one below.</>}
        </div>
      )}
      {msg && <p className="mb-4 rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{msg}</p>}
      {err && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Current plan</div>
              <div className="mt-1 text-2xl font-bold text-ink-900">{sub.plan.name}</div>
              <div className="mt-1 text-sm text-ink-500">{fmt(sub.plan.monthly_price, sub.plan.currency)} / month</div>
            </div>
            <Badge value={sub.status} />
          </div>

          {sub.is_trial && trialDays !== null && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning-100 bg-warning-50 px-4 py-3 text-sm text-warning-700">
              <IconClock className="h-4 w-4 shrink-0" />
              {trialDays > 0
                ? <span><strong>{trialDays} day{trialDays === 1 ? "" : "s"}</strong> left in your free trial. Pay for a plan below to keep going after it.</span>
                : <span>Your trial has ended — pay for a plan below to keep full access.</span>}
            </div>
          )}
          {sub.status === "past_due" && (
            <div className="mt-4 rounded-xl border border-warning-100 bg-warning-50 px-4 py-3 text-sm text-warning-700">
              Your paid period ended on <strong>{date(sub.current_period_end)}</strong>. Pay now to keep full access.
            </div>
          )}
          {sub.status === "limited" && !sub.is_trial && (
            <div className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
              Your subscription is unpaid. Pay for a plan below to restore full access.
            </div>
          )}
          {sub.next_plan && (
            <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50 px-4 py-3 text-sm text-ink-700">
              Moves to <strong>{sub.next_plan.name}</strong> on {date(sub.next_plan_at)}, when the current paid period ends.
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-ink-400"><IconUsers className="h-3.5 w-3.5" /> Seats used</div>
              <div className="mt-1 text-lg font-bold text-ink-900">{sub.seats_used}{cap ? ` / ${cap}` : ""}</div>
              {cap ? (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full brand-gradient" style={{ width: `${seatPct}%` }} />
                </div>
              ) : <div className="mt-2 text-[11px] text-ink-400">Unlimited</div>}
            </div>
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="text-xs text-ink-400">Paid until</div>
              <div className="mt-1 text-sm font-semibold text-ink-800">{sub.status === "active" || sub.status === "past_due" ? date(sub.current_period_end) : "—"}</div>
            </div>
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="text-xs text-ink-400">Last payment</div>
              <div className="mt-1 text-sm font-semibold text-ink-800">{date(sub.last_payment_at)}</div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Plan features</div>
          <div className="space-y-2.5">
            {sub.entitlements.map((e) => (
              <div key={e.code} className="flex items-start gap-2.5">
                <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${e.enabled ? "bg-success-50 text-success-600" : "bg-ink-100 text-ink-300"}`}>
                  <IconCheck className="h-3 w-3" />
                </span>
                <span>
                  <span className={`block text-sm font-medium ${e.enabled ? "text-ink-800" : "text-ink-400"}`}>{e.name}</span>
                  {e.description && <span className="block text-xs text-ink-400">{e.description}</span>}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-8">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Plans</div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {plans.map((p) => {
            const current = p.code === sub.plan.code;
            return (
              <Card key={p.code} className={`flex flex-col p-5 ${current ? "ring-2 ring-brand-500" : ""}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-ink-900">{p.name}</span>
                  {p.is_featured && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-600">Popular</span>}
                  {current && <span className="ml-auto text-[11px] font-semibold text-brand-600">Current</span>}
                </div>
                <div className="mt-1 text-2xl font-bold text-ink-900">{fmt(p.monthly_price, p.currency)}<span className="text-sm font-medium text-ink-400"> /mo</span></div>
                <div className="mt-1 text-xs text-ink-500">{p.user_cap ? `Up to ${p.user_cap} team members` : "Unlimited team members"}</div>
                {p.description && <p className="mt-2 text-xs text-ink-400">{p.description}</p>}
                <div className="mt-auto space-y-2 pt-4">
                  <Button className="w-full" onClick={() => openPay(p)}>{current && sub.status === "active" ? "Pay for more months" : "Pay for this plan"}</Button>
                  {sub.status === "trialing" && !current && (
                    <Button variant="subtle" className="w-full" disabled={switching === p.code} onClick={() => trySwitch(p.code)}>
                      {switching === p.code ? "Switching…" : "Try it during the trial"}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-400">
          {opts.online ? `Pay online with ${opts.provider_label}. ` : "Pay by bank transfer or mobile money; we'll record it and extend your plan. "}
          A cheaper plan paid during a running period starts when that period ends.
        </p>
      </div>

      <div className="mt-8">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Payment history</div>
        <Card className="overflow-hidden p-0">
          {history.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-400">No payments yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-ink-200 bg-ink-50">
                  <tr className="text-left text-xs font-medium text-ink-500">
                    <th className="px-4 py-3">Paid on</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3">Covers</th><th className="px-4 py-3">How</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {history.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-700">{date(p.paid_on)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{fmt(p.amount, p.currency)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-700">{date(p.period_start)} – {date(p.period_end)}</td>
                      <td className="px-4 py-3 text-ink-700">{p.method}{p.reference ? <span className="block text-xs text-ink-500">{p.reference}</span> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Modal open={!!paying} onClose={() => !busy && setPaying(null)} size="sm" title={`Pay for ${paying?.name ?? ""}`}
        subtitle={sub.status === "active" && paying && paying.code !== sub.plan.code && Number(paying.monthly_price) < Number(sub.plan.monthly_price)
          ? `You stay on ${sub.plan.name} until ${date(sub.current_period_end)}, then move to ${paying.name}.`
          : sub.status === "active" ? `Added after your current period, which ends ${date(sub.current_period_end)}.` : undefined}>
        <div className="space-y-3">
          <Select label="How many months" value={months} onChange={(e) => setMonths(e.target.value)}>
            {opts.months.map((m) => <option key={m} value={String(m)}>{m} month{m === 1 ? "" : "s"}</option>)}
          </Select>
          {opts.networks.length > 0 && (
            <Select label="Mobile money network" value={network} onChange={(e) => setNetwork(e.target.value)}>
              {opts.networks.map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          )}
          {opts.needs_phone && (
            <Field label="Mobile money number" required inputMode="tel" placeholder="07XX XXX XXX" hint="You'll get a prompt on this phone to approve with your PIN."
              value={phone} onChange={(e) => setPhone(e.target.value)} />
          )}
          <div className="flex items-baseline justify-between rounded-xl bg-ink-50 px-4 py-3">
            <span className="text-sm text-ink-600">Total</span>
            <span className="text-xl font-bold tabular-nums text-ink-900">{paying ? fmt(total, paying.currency) : ""}</span>
          </div>
          <p className="text-xs text-ink-500">
            {opts.flow === "redirect" ? `You'll finish on ${opts.provider_label}'s secure page and come back here.` : "You stay on this page; approve the prompt on your phone."}
            {" "}Your plan is extended as soon as the payment is confirmed.
          </p>
          {payErr && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{payErr}</p>}
        </div>
        <ModalActions>
          <Button variant="ghost" onClick={() => setPaying(null)}>Cancel</Button>
          <Button loading={busy} loadingLabel="Sending…" disabled={opts.needs_phone && phone.replace(/\D/g, "").length < 9} onClick={pay}>
            {opts.flow === "redirect" ? "Continue to payment" : `Pay ${paying ? fmt(total, paying.currency) : ""}`}
          </Button>
        </ModalActions>
      </Modal>

      <Modal open={bankOpen} onClose={() => setBankOpen(false)} size="sm" title="How to pay"
        subtitle="Online payment is coming soon. For now, pay by bank transfer or mobile money.">
        <div className="whitespace-pre-line rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-800">
          {opts.bank_instructions || "Contact Shehena support for our bank details."}
        </div>
        <p className="mt-3 text-xs text-ink-500">Use your workspace name as the reference. We'll record the payment and extend your plan, and it will show in your payment history.</p>
        <ModalActions><Button onClick={() => setBankOpen(false)}>Done</Button></ModalActions>
      </Modal>
    </div>
  );
}

export default function Billing() {
  return <Suspense fallback={null}><BillingPage /></Suspense>;
}
