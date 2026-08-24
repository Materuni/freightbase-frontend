"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { workspaceUrl, BASE_DOMAIN } from "@/lib/tenant";
import { Button, Field } from "@/components/primitives";
import { AuthSplitShell } from "@/components/AuthSplitShell";
import { PLATFORM_NAME } from "@/lib/brand";
import { IconCheck, IconArrowRight } from "@/components/icons";

function slugifyLive(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

type SubStatus = "idle" | "checking" | "available" | "taken";
type StepId = "you" | "company" | "security";

const STEPS: { id: StepId; short: string; title: string; subtitle: string }[] = [
  { id: "you", short: "You", title: "About you", subtitle: "We'll use this as the owner account for your workspace." },
  { id: "company", short: "Company", title: "Your workspace", subtitle: "Company name and the web address your team will use." },
  { id: "security", short: "Create", title: "Choose a password", subtitle: "Then we'll provision the workspace and sign you in." },
];

function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s += 1;
  return Math.min(4, s);
}

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    admin_first_name: "", admin_last_name: "", admin_email: "",
    company_name: "", subdomain: "", admin_password: "",
  });
  const [subEdited, setSubEdited] = useState(false);
  const [subStatus, setSubStatus] = useState<SubStatus>("idle");
  const [subReason, setSubReason] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (subEdited) return;
    setF((prev) => ({ ...prev, subdomain: slugifyLive(prev.company_name) }));
  }, [f.company_name, subEdited]);

  useEffect(() => {
    if (checkTimer.current) clearTimeout(checkTimer.current);
    const sub = f.subdomain;
    if (!sub) { setSubStatus("idle"); return; }
    if (sub.length < 3) { setSubStatus("taken"); setSubReason("Use at least 3 characters."); return; }
    setSubStatus("checking");
    checkTimer.current = setTimeout(() => {
      api.get("/api/v1/auth/check-subdomain/", { params: { value: sub } })
        .then((r) => {
          setSubStatus(r.data.available ? "available" : "taken");
          setSubReason(r.data.reason || "");
        })
        .catch(() => { setSubStatus("idle"); });
    }, 400);
    return () => { if (checkTimer.current) clearTimeout(checkTimer.current); };
  }, [f.subdomain]);

  const current = STEPS[step];
  const score = passwordScore(f.admin_password);

  function validateStep() {
    if (current.id === "you") {
      if (!f.admin_first_name.trim() || !f.admin_last_name.trim()) return "Enter your first and last name.";
      if (!f.admin_email.trim()) return "Enter your email.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.admin_email)) return "Enter a valid email address.";
    }
    if (current.id === "company") {
      if (!f.company_name.trim()) return "Enter your company name.";
      if (subStatus === "taken") return subReason || "Choose an available workspace name.";
      if (subStatus === "checking" || !f.subdomain) return "Wait for the workspace address check to finish.";
    }
    if (current.id === "security") {
      if (f.admin_password.length < 8) return "Password must be at least 8 characters.";
      if (f.admin_password !== confirmPassword) return "Passwords don't match.";
    }
    return null;
  }

  function next(e?: React.FormEvent) {
    e?.preventDefault();
    const message = validateStep();
    if (message) { setErr(message); return; }
    setErr(null);
    if (step < STEPS.length - 1) setStep((n) => n + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = validateStep();
    if (message) { setErr(message); return; }
    setBusy(true); setErr(null);
    try {
      const { data } = await api.post("/api/v1/auth/register/", f);
      setOpening(true);
      window.location.href = `${workspaceUrl(data.subdomain)}/handoff?code=${encodeURIComponent(data.handoff_code)}`;
    } catch (e: any) {
      const d = e.response?.data;
      setErr(typeof d === "object" ? Object.values(d).flat().join(" ") : "Registration failed.");
      setBusy(false);
    }
  }

  if (opening) {
    return (
      <AuthSplitShell eyebrow="One moment" title="Opening your workspace…" subtitle="Signing you in on your new workspace.">
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          Please wait…
        </div>
      </AuthSplitShell>
    );
  }

  return (
    <AuthSplitShell
      eyebrow="Start free"
      title="Create your workspace"
      subtitle="Starter trial, no card required. About a minute."
      footer={
        <p className="text-center text-sm text-ink-500">
          Already have an account? <Link href="/login" className="font-semibold text-brand-600 underline-offset-4 hover:underline">Sign in</Link>
        </p>
      }
    >
      <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={`h-1 rounded-full transition-colors ${done || active ? "bg-brand-500" : "bg-ink-200"}`} />
              <span className={`flex items-center gap-1 truncate text-[11px] font-medium ${active ? "text-ink-800" : "text-ink-400"}`}>
                {done && <IconCheck className="h-3 w-3 shrink-0 text-brand-600" />}
                {s.short}
              </span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={current.id === "security" ? submit : next} className="space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-ink-900">{current.title}</h2>
          <p className="mt-1 text-sm text-ink-500">{current.subtitle}</p>
        </div>

        {current.id === "you" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="First name" name="admin_first_name" autoComplete="given-name" value={f.admin_first_name} onChange={(e) => setF({ ...f, admin_first_name: e.target.value })} required autoFocus />
              <Field label="Last name" name="admin_last_name" autoComplete="family-name" value={f.admin_last_name} onChange={(e) => setF({ ...f, admin_last_name: e.target.value })} required />
            </div>
            <Field
              label="Email" type="email" name="email" autoComplete="username" value={f.admin_email}
              onChange={(e) => setF({ ...f, admin_email: e.target.value })}
              required hint={`This is how you'll sign in. Email is unique across ${PLATFORM_NAME}.`}
            />
          </div>
        )}

        {current.id === "company" && (
          <div className="space-y-4">
            <Field
              label="Company name" name="company_name" autoComplete="organization" value={f.company_name}
              onChange={(e) => setF({ ...f, company_name: e.target.value })}
              required autoFocus
            />
            <div>
              <span className="mb-1.5 block text-sm font-medium text-ink-700">Workspace address</span>
              <div className="flex items-stretch overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10">
                <input
                  name="subdomain"
                  autoComplete="off"
                  value={f.subdomain}
                  onChange={(e) => { setSubEdited(true); setF({ ...f, subdomain: slugifyLive(e.target.value) }); }}
                  placeholder="your-company"
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-ink-800 outline-none placeholder:text-ink-400"
                  required
                />
                <span className="flex items-center border-l border-ink-100 bg-ink-50 px-3 text-sm text-ink-400 whitespace-nowrap">
                  .{BASE_DOMAIN}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                {subStatus === "checking" && <span className="text-ink-400">Checking availability…</span>}
                {subStatus === "available" && (
                  <span className="flex items-center gap-1 text-emerald-600">
                    <IconCheck className="h-3.5 w-3.5" /> Available —{" "}
                    <span className="font-semibold">{f.subdomain}.{BASE_DOMAIN}</span>
                  </span>
                )}
                {subStatus === "taken" && <span className="text-red-600">{subReason || "That name isn't available."}</span>}
                {subStatus === "idle" && <span className="text-ink-400">Your team will sign in at this address.</span>}
              </div>
            </div>
          </div>
        )}

        {current.id === "security" && (
          <div className="space-y-4">
            {/* Keep email in the same form as the password so Chrome/Google
                Password Manager saves the email, not the workspace slug. */}
            <Field
              label="Email" type="email" name="email" autoComplete="username"
              value={f.admin_email} readOnly
              className="bg-ink-50"
              hint="This is how you'll sign in."
            />
            <div>
              <Field
                label="Password" type="password" name="new-password" value={f.admin_password}
                onChange={(e) => setF({ ...f, admin_password: e.target.value })}
                required minLength={8} autoFocus autoComplete="new-password"
              />
              <div className="mt-2 flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full ${
                      i < score
                        ? score <= 1 ? "bg-error-500" : score === 2 ? "bg-warning-500" : "bg-success-500"
                        : "bg-ink-200"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-ink-400">At least 8 characters. Mix letters and numbers for a stronger password.</p>
            </div>
            <Field
              label="Confirm password" type="password" name="new-password-confirm" value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required minLength={8} autoComplete="new-password"
            />
            <div className="rounded-2xl border border-ink-100 bg-ink-50/80 p-4">
              <p className="text-xs font-semibold text-ink-800">What we'll create</p>
              <ul className="mt-2 space-y-1.5 text-xs text-ink-500">
                <li>A workspace for <span className="font-medium text-ink-800">{f.company_name || "your company"}</span></li>
                <li>Address <span className="font-medium text-ink-800">{f.subdomain}.{BASE_DOMAIN}</span></li>
                <li>Owner account for <span className="font-medium text-ink-800">{f.admin_first_name} {f.admin_last_name}</span> ({f.admin_email})</li>
                <li>Starter plan with a free trial — upgrade later in Billing</li>
              </ul>
            </div>
          </div>
        )}

        {err && <p className="rounded-xl bg-error-50 px-3 py-2 text-xs font-medium text-error-700">{err}</p>}

        <div className="flex items-center gap-3 pt-1">
          {step > 0 && (
            <button
              type="button"
              onClick={() => { setErr(null); setStep((n) => n - 1); }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 hover:text-ink-800"
            >
              Back
            </button>
          )}
          <Button
            type="submit"
            loading={busy}
            loadingLabel="Creating…"
            disabled={current.id === "company" && (subStatus === "taken" || subStatus === "checking")}
            className="flex-1"
          >
            {current.id === "security" ? "Create workspace" : <>Continue <IconArrowRight className="h-4 w-4" /></>}
          </Button>
        </div>
        {current.id === "security" && (
          <p className="text-center text-xs text-ink-400">
            By creating an account you agree to our <span className="font-medium text-ink-600">Terms</span> and <span className="font-medium text-ink-600">Privacy Policy</span>.
          </p>
        )}
      </form>
    </AuthSplitShell>
  );
}
