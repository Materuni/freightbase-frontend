"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { workspaceState } from "@/lib/console";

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
