"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ROLE_TONE, workspaceState } from "@/lib/console";

export function Panel({ title, subtitle, action, children, flush = false }: {
  title: string; subtitle?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
          {subtitle ? <p className="text-xs text-ink-500">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, note, tone = "text-ink-900", href }: {
  label: string; value: ReactNode; note?: ReactNode; tone?: string; href?: string;
}) {
  const body = (
    <>
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${tone}`}>{value}</p>
      {note ? <p className="mt-0.5 text-xs text-ink-500">{note}</p> : null}
    </>
  );
  const cls = "block rounded-xl border border-ink-200 bg-white px-4 py-3.5";
  return href ? <Link href={href} className={`${cls} transition hover:border-brand-300 hover:shadow-sm`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function StatePill({ w }: { w: { status: string; schema_status: string; subscription_status: string | null } }) {
  const [label, tone] = workspaceState(w);
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}

export function PageTitle({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
        {subtitle ? <div className="mt-1 text-sm text-ink-500">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** A value to pass on (invite link, code, reset link) with a Copy button. */
export function CopyField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  }
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-ink-500">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 py-1.5 pl-3 pr-1.5">
        <span className={`min-w-0 flex-1 truncate text-sm text-ink-900 ${mono ? "font-mono text-base tracking-[0.3em]" : ""}`} title={value}>{value}</span>
        <button type="button" onClick={copy} className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-100">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export function RolePill({ role, label }: { role: string; label: string }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_TONE[role] ?? "bg-ink-100 text-ink-700"}`}>{label}</span>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{children}</p> : null;
}
