"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Card, Badge, Button } from "@/components/primitives";
import { IconCard, IconCheck, IconClock, IconUsers } from "@/components/icons";

interface Plan {
  id: string; code: string; name: string; description: string;
  monthly_price: string; currency: string; user_cap: number | null; is_featured: boolean;
}
interface Entitlement { code: string; name: string; description: string; enabled: boolean }
interface Subscription {
  id: string; plan: Plan; status: string; is_trial: boolean; is_paid: boolean;
  trial_started_at: string | null; trial_ends_at: string | null; current_period_end: string | null;
  payment_method: string; last_payment_at: string | null; seats_used: number; entitlements: Entitlement[];
}

function money(p: Plan) {
  return `${p.currency} ${Number(p.monthly_price).toLocaleString()}`;
}

function daysLeft(iso: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

const STATUS_LABEL: Record<string, string> = {
  trialing: "Free trial", active: "Active", past_due: "Payment overdue",
  limited: "Limited access", cancelled: "Cancelled",
};

export default function Billing() {
  const [sub, setSub] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get("/api/v1/billing/subscription/").then((r) => setSub(r.data)).catch(() => setSub(null));
  useEffect(() => {
    load();
    api.get("/api/v1/plans/").then((r) => setPlans(apiList(r.data))).catch(() => setPlans([]));
  }, []);

  async function changePlan(code: string) {
    if (!sub || code === sub.plan.code) return;
    setSwitching(code); setErr(null); setMsg(null);
    try {
      const { data } = await api.post("/api/v1/billing/change-plan/", { plan_code: code });
      setSub(data);
      setMsg(`Switched to the ${data.plan.name} plan.`);
    } catch (e: any) {
      const d = e.response?.data;
      setErr(d?.detail ?? "Couldn't change plan.");
    } finally { setSwitching(null); }
  }

  if (!sub) return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink-900">Billing</h1>
      <Card className="p-6 text-sm text-ink-500">No subscription found for this workspace.</Card>
    </div>
  );

  const trialDays = sub.is_trial ? daysLeft(sub.trial_ends_at) : null;
  const cap = sub.plan.user_cap;
  const seatPct = cap ? Math.min(100, Math.round((sub.seats_used / cap) * 100)) : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900"><span className="text-brand-500"><IconCard /></span> Billing</h1>
        <p className="text-sm text-ink-500">New workspaces start on a Starter trial. Upgrade anytime below.</p>
      </div>

      {msg && <p className="mb-4 rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700">{msg}</p>}
      {err && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Current plan</div>
              <div className="mt-1 text-2xl font-bold text-ink-900">{sub.plan.name}</div>
              <div className="mt-1 text-sm text-ink-500">{money(sub.plan)} / month</div>
            </div>
            <Badge value={sub.status} />
          </div>

          {sub.is_trial && trialDays !== null && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning-100 bg-warning-50 px-4 py-3 text-sm text-warning-700">
              <IconClock className="h-4 w-4 shrink-0" />
              {trialDays > 0
                ? <span><strong>{trialDays} day{trialDays === 1 ? "" : "s"}</strong> left in your free trial.</span>
                : <span>Your trial has ended — choose a plan below to keep full access.</span>}
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-ink-400"><IconUsers className="h-3.5 w-3.5" /> Seats used</div>
              <div className="mt-1 text-lg font-bold text-ink-900">{sub.seats_used}{cap ? ` / ${cap}` : ""}</div>
              {cap && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full brand-gradient" style={{ width: `${seatPct}%` }} />
                </div>
              )}
              {!cap && <div className="mt-2 text-[11px] text-ink-400">Unlimited</div>}
            </div>
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="text-xs text-ink-400">Payment method</div>
              <div className="mt-1 text-sm font-semibold capitalize text-ink-800">{sub.payment_method.replace(/_/g, " ")}</div>
            </div>
            <div className="rounded-xl border border-ink-100 p-3.5">
              <div className="text-xs text-ink-400">Last payment</div>
              <div className="mt-1 text-sm font-semibold text-ink-800">
                {sub.last_payment_at ? new Date(sub.last_payment_at).toLocaleDateString() : "—"}
              </div>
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
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Available plans</div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {plans.map((p) => {
            const current = p.code === sub.plan.code;
            return (
              <Card key={p.code} className={`p-5 ${current ? "ring-2 ring-brand-500" : ""}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-ink-900">{p.name}</span>
                  {p.is_featured && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-600">Popular</span>}
                </div>
                <div className="mt-1 text-2xl font-bold text-ink-900">{money(p)}<span className="text-sm font-medium text-ink-400"> /mo</span></div>
                <div className="mt-1 text-xs text-ink-500">{p.user_cap ? `Up to ${p.user_cap} team members` : "Unlimited team members"}</div>
                {p.description && <p className="mt-2 text-xs text-ink-400">{p.description}</p>}
                <Button
                  variant={current ? "subtle" : "primary"} disabled={current || switching === p.code}
                  onClick={() => changePlan(p.code)} className="mt-4 w-full"
                >
                  {current ? "Current plan" : switching === p.code ? "Switching…" : "Switch to this plan"}
                </Button>
              </Card>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-400">
          Plan changes take effect immediately. Payment collection isn't wired up yet — contact your account manager to settle invoices for paid tiers.
        </p>
      </div>
    </div>
  );
}
