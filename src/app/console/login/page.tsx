"use client";
import { useState } from "react";
import { consoleApi, useConsole, apiError } from "@/lib/console";
import { Button, Field } from "@/components/primitives";

export default function ConsoleLoginPage() {
  const set = useConsole((s) => s.set);
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data } = await consoleApi.post("/login/", form);
      set({ access: data.access, refresh: data.refresh, user: data.user });
      window.location.replace("/");
    } catch (err) {
      setError(apiError(err, "Couldn't sign in. Check your connection and try again."));
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl brand-gradient text-lg font-bold text-white">S</span>
          <div>
            <h1 className="text-xl font-bold text-ink-900">Platform console</h1>
            <p className="text-sm text-ink-500">Shehena team only</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-ink-200 bg-white p-6 shadow-sm">
          <Field label="Email" type="email" autoComplete="username" required value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          <Field label="Password" type="password" autoComplete="current-password" required value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
          {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
          <Button type="submit" loading={busy} loadingLabel="Signing in…" className="w-full">Sign in</Button>
        </form>
        <p className="mt-4 text-center text-sm text-ink-500">
          Invited to the team? <a href="/accept-invite" className="font-semibold text-brand-600 hover:text-brand-700">Enter your code</a>
        </p>
        <p className="mt-2 text-center text-xs text-ink-400">Access is given by a founder. Every action is recorded.</p>
      </div>
    </div>
  );
}
