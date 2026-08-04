"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { workspaceUrl } from "@/lib/tenant";
import { Button, Field } from "@/components/primitives";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { IconCheck, IconArrowRight } from "@/components/icons";

interface Plan {
  id: string; code: string; name: string; description: string;
  monthly_price: string; currency: string; user_cap: number | null; is_featured: boolean;
}

function money(p: Plan) {
  const n = Number(p.monthly_price);
  return `${p.currency} ${n.toLocaleString()}`;
}

export default function RegisterPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [f, setF] = useState({ company_name: "", plan_code: "", admin_username: "", admin_email: "", admin_password: "" });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ url: string; company: string; trialEnds: string | null } | null>(null);

  useEffect(() => {
    api.get("/api/v1/plans/").then((r) => {
      const list: Plan[] = r.data;
      setPlans(list);
      const preferred = list.find((p) => p.is_featured) ?? list[0];
      if (preferred) setF((prev) => ({ ...prev, plan_code: prev.plan_code || preferred.code }));
    }).catch(() => setPlans([]));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (f.admin_password !== confirmPassword) { setErr("Passwords don't match."); return; }
    setBusy(true);
    try {
      const { data } = await api.post("/api/v1/auth/register/", f);
      setDone({
        url: workspaceUrl(data.subdomain),
        company: data.tenant.name,
        trialEnds: data.subscription?.trial_ends_at ?? null,
      });
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Registration failed.");
    } finally { setBusy(false); }
  }

  if (done) return (
    <AuthSplitShell eyebrow="Workspace created" title="You're all set 🎉" subtitle={`${done.company} now has its own isolated workspace.`}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
          <div className="flex items-center gap-2 text-brand-700"><IconCheck className="h-5 w-5" /><span className="font-semibold">Workspace provisioned</span></div>
          <p className="mt-2 text-sm text-ink-600">Your own database, subdomain and admin account are live. Sign in there to start adding clients, fleet and trips.</p>
          {done.trialEnds && (
            <p className="mt-2 text-sm font-medium text-brand-700">
              Trial runs until {new Date(done.trialEnds).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}.
            </p>
          )}
        </div>
        <a href={`${done.url}/login`} className="flex w-full items-center justify-center gap-2 rounded-xl brand-gradient px-4 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:brightness-105">
          Go to your workspace <IconArrowRight className="h-4 w-4" />
        </a>
        <p className="break-all text-center text-xs text-ink-400">{done.url}</p>
      </div>
    </AuthSplitShell>
  );

  return (
    <AuthSplitShell
      eyebrow="Start free"
      title="Create your workspace"
      subtitle="No card required, cancel whenever you like."
      footer={
        <p className="text-center text-sm text-ink-500">
          Already have an account? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Company name" value={f.company_name} onChange={(e) => setF({ ...f, company_name: e.target.value })} required autoFocus />

        <div>
          <span className="mb-1.5 block text-sm font-medium text-ink-600">Choose a plan</span>
          {plans.length === 0 ? (
            <div className="rounded-xl border border-ink-200 px-3.5 py-3 text-sm text-ink-400">Loading plans…</div>
          ) : (
            <div className="grid gap-2">
              {plans.map((p) => {
                const selected = f.plan_code === p.code;
                return (
                  <button
                    type="button" key={p.code}
                    onClick={() => setF({ ...f, plan_code: p.code })}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                      selected ? "border-brand-500 bg-brand-50 ring-4 ring-brand-500/10" : "border-ink-200 bg-white hover:border-ink-300"
                    }`}
                  >
                    <span>
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink-800">{p.name}</span>
                        {p.is_featured && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-600">Popular</span>}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        {p.user_cap ? `Up to ${p.user_cap} team members` : "Unlimited team members"}
                        {p.description ? ` · ${p.description}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-bold text-ink-800">{money(p)}</span>
                      <span className="block text-[11px] text-ink-400">per month</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Admin username" value={f.admin_username} onChange={(e) => setF({ ...f, admin_username: e.target.value })} required />
          <Field label="Admin email" type="email" value={f.admin_email} onChange={(e) => setF({ ...f, admin_email: e.target.value })} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Password" type="password" value={f.admin_password} onChange={(e) => setF({ ...f, admin_password: e.target.value })} required minLength={8} />
          <Field label="Confirm password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} />
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <Button type="submit" disabled={busy || !f.plan_code} className="w-full">{busy ? "Creating…" : "Create account"}</Button>
        <p className="text-center text-xs text-ink-400">
          By creating an account you agree to our <span className="font-medium text-ink-600">Terms</span> and <span className="font-medium text-ink-600">Privacy Policy</span>.
        </p>
      </form>
    </AuthSplitShell>
  );
}
