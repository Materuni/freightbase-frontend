"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { consoleApi, useConsole, apiError } from "@/lib/console";
import { Button, Field } from "@/components/primitives";
import { ErrorNote, RolePill } from "@/components/console/bits";

interface Invite { email: string; name: string; role: string; role_label: string; invited_by: string | null; has_account: boolean }

function Accept() {
  const token = useSearchParams().get("token") || "";
  const set = useConsole((s) => s.set);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [code, setCode] = useState({ email: "", code: "" });
  const [form, setForm] = useState({ first_name: "", last_name: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    consoleApi.post("/invites/lookup/", { token }).then((r) => setInvite(r.data))
      .catch((e) => setError(apiError(e, "Couldn't open this invitation.")))
      .finally(() => setChecking(false));
  }, [token]);

  useEffect(() => {
    if (!invite?.name || invite.has_account) return;
    const [first, ...rest] = invite.name.split(" ");
    setForm((f) => ({ ...f, first_name: f.first_name || first, last_name: f.last_name || rest.join(" ") }));
  }, [invite]);

  async function checkCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const { data } = await consoleApi.post("/invites/lookup/", code); setInvite(data); }
    catch (err) { setError(apiError(err, "Couldn't check the code.")); }
    finally { setBusy(false); }
  }

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    if (!invite!.has_account && form.password !== form.confirm) { setError("The two passwords don't match."); return; }
    setBusy(true); setError(null);
    try {
      const { data } = await consoleApi.post("/invites/accept/", { ...(token ? { token } : code), ...form });
      set({ access: data.access, refresh: data.refresh, user: data.user });
      window.location.replace("/");
    } catch (err) { setError(apiError(err, "Couldn't accept the invitation.")); setBusy(false); }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl brand-gradient text-lg font-bold text-white">S</span>
          <div>
            <h1 className="text-xl font-bold text-ink-900">Join the console team</h1>
            <p className="text-sm text-ink-500">Shehena Platform console</p>
          </div>
        </div>
        <div className="rounded-2xl border border-ink-200 bg-white p-6 shadow-sm">
          {checking ? <p className="text-sm text-ink-500">Checking your invitation…</p> : !invite ? (
            token ? <ErrorNote>{error}</ErrorNote> : (
              <form onSubmit={checkCode} className="space-y-4">
                <p className="text-sm text-ink-600">Enter the email you were invited with and the 6-digit code from the invitation.</p>
                <Field label="Email" type="email" required autoComplete="username" value={code.email} onChange={(e) => setCode((c) => ({ ...c, email: e.target.value }))} />
                <Field label="Code" required inputMode="numeric" maxLength={6} placeholder="000000" value={code.code}
                  onChange={(e) => setCode((c) => ({ ...c, code: e.target.value.replace(/\D/g, "").slice(0, 6) }))} />
                <ErrorNote>{error}</ErrorNote>
                <Button type="submit" loading={busy} disabled={code.code.length !== 6} className="w-full">Continue</Button>
              </form>
            )
          ) : (
            <form onSubmit={accept} className="space-y-4">
              <div className="rounded-xl bg-ink-50 px-4 py-3 text-sm">
                <p className="text-ink-600">{invite.invited_by ? `${invite.invited_by} invited` : "You're invited"}</p>
                <p className="mt-0.5 font-semibold text-ink-900">{invite.email}</p>
                <div className="mt-2 flex items-center gap-2 text-ink-600">as <RolePill role={invite.role} label={invite.role_label} /></div>
              </div>
              {invite.has_account ? (
                <>
                  <p className="text-sm text-ink-600">You already have a Shehena account with this email. Confirm it's you with its password.</p>
                  <Field label="Password" type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="First name" required value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} />
                    <Field label="Last name" value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} />
                  </div>
                  <Field label="Password" type="password" required autoComplete="new-password" hint="At least 8 characters, not only numbers." value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
                  <Field label="Confirm password" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} />
                </>
              )}
              <ErrorNote>{error}</ErrorNote>
              <Button type="submit" loading={busy} loadingLabel="Joining…" className="w-full">Join and sign in</Button>
            </form>
          )}
        </div>
        <p className="mt-4 text-center text-sm text-ink-500">Already on the team? <a href="/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</a></p>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return <Suspense fallback={null}><Accept /></Suspense>;
}
