"use client";
import type { ComponentType, ReactNode, SVGProps } from "react";
import Link from "next/link";
import { Card } from "@/components/primitives";
import { IconArrowRight } from "@/components/icons";

export { ListFilterBar as DataTableToolbar } from "@/components/ListFiltersCollapse";
export { WorkflowStepper } from "@/components/WorkflowStepper";

export function PageHeader({ title, subtitle, icon, actions }: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="ui-page-title flex items-center gap-2 text-ink-900">
          {icon && <span className="shrink-0 text-brand-500">{icon}</span>}{title}
        </h1>
        {subtitle && <p className="ui-body mt-1 text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

type MetricTone = "brand" | "accent" | "success" | "warning" | "neutral";
const METRIC_TONES: Record<MetricTone, { surface: string; icon: string; signal: string }> = {
  brand: { surface: "bg-brand-50/70", icon: "bg-brand-100 text-brand-700", signal: "bg-brand-100 text-brand-700" },
  accent: { surface: "bg-accent-50/65", icon: "bg-accent-100 text-accent-700", signal: "bg-accent-100 text-accent-700" },
  success: { surface: "bg-success-50/65", icon: "bg-success-100 text-success-700", signal: "bg-success-100 text-success-700" },
  warning: { surface: "bg-warning-50/65", icon: "bg-warning-100 text-warning-700", signal: "bg-warning-100 text-warning-700" },
  neutral: { surface: "bg-ink-50", icon: "bg-ink-100 text-ink-700", signal: "bg-ink-100 text-ink-600" },
};

export function MetricCard({ href, label, value, context, signal, tone = "brand", icon: Icon, trend }: {
  href?: string;
  label: string;
  value: string;
  context?: string;
  signal?: string;
  tone?: MetricTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  trend?: { label: string; direction?: "up" | "down" | "flat" };
}) {
  const colors = METRIC_TONES[tone];
  const body = (
    <>
      <div className="absolute inset-0 -z-10 bg-white/70 dark:bg-ink-50/70" />
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${colors.icon}`}><Icon className="h-5 w-5" /></span>
        {signal && <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${colors.signal}`}>{signal}</span>}
      </div>
      <div className="mt-3 text-xs font-semibold text-ink-500">{label}</div>
      <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-ink-900">{value}</div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <p className="text-xs leading-5 text-ink-500">{trend?.label || context}</p>
        {href && <IconArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />}
      </div>
    </>
  );
  const cls = `group relative isolate min-h-40 overflow-hidden rounded-2xl border border-ink-100 p-4 shadow-card transition duration-200 ${colors.surface}`;
  return href
    ? <Link href={href} className={`${cls} hover:-translate-y-0.5 hover:border-ink-200 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}>{body}</Link>
    : <article className={cls}>{body}</article>;
}

export function FormSection({ title, description, actions, children, className = "" }: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`space-y-5 border border-ink-100 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="ui-section-title text-ink-900">{title}</h2>{description && <p className="ui-supporting mt-0.5 text-ink-400">{description}</p>}</div>
        {actions}
      </div>
      {children}
    </Card>
  );
}

export function StickyActionBar({ leading, children }: { leading?: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-6 -mb-6 flex items-center justify-between gap-3 border-t border-ink-100 bg-white/95 px-6 py-4 shadow-[0_-10px_24px_-18px_rgba(16,75,89,0.45)] backdrop-blur-sm dark:bg-ink-100/95">
      <div>{leading}</div><div className="flex items-center gap-3">{children}</div>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", description, action, icon }: { title?: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="mx-auto flex max-w-md flex-col items-center px-5 py-10 text-center">{icon && <div className="mb-3 text-ink-300">{icon}</div>}<h3 className="text-sm font-semibold text-ink-700">{title}</h3>{description && <p className="mt-1 text-xs leading-5 text-ink-400">{description}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}

export function ErrorState({ title = "Something went wrong", message, action }: { title?: string; message?: string; action?: ReactNode }) {
  return <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-5 py-10 text-center"><h3 className="text-sm font-semibold text-error-700">{title}</h3>{message && <p className="mt-1 text-xs leading-5 text-error-600">{message}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-lg bg-ink-100 ${className}`} />;
}

export interface StatusTimelineItem { id: string; title: string; description?: string; meta?: string; status?: "complete" | "current" | "upcoming" | "error" }
export function StatusTimeline({ items }: { items: StatusTimelineItem[] }) {
  return <ol className="space-y-0">{items.map((item, index) => { const tone = item.status === "error" ? "bg-error-500" : item.status === "complete" ? "bg-success-500" : item.status === "current" ? "bg-brand-500 ring-4 ring-brand-100" : "bg-ink-200"; return <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">{index < items.length - 1 && <span className="absolute left-[7px] top-4 h-[calc(100%-0.25rem)] w-px bg-ink-200" />}<span className={`relative mt-1 h-3.5 w-3.5 shrink-0 rounded-full ${tone}`} /><div className="min-w-0"><div className="text-sm font-semibold text-ink-800">{item.title}</div>{item.description && <p className="mt-0.5 text-xs text-ink-500">{item.description}</p>}{item.meta && <p className="mt-1 text-[11px] text-ink-400">{item.meta}</p>}</div></li>; })}</ol>;
}

export interface AttentionItem { id: string; title: string; description?: string; href?: string; tone?: "warning" | "error" | "brand" }
export function AttentionQueue({ items, emptyMessage = "Nothing needs attention." }: { items: AttentionItem[]; emptyMessage?: string }) {
  if (!items.length) return <EmptyState title="All caught up" description={emptyMessage} />;
  return <div className="divide-y divide-ink-100">{items.map((item) => { const content = <><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.tone === "error" ? "bg-error-500" : item.tone === "brand" ? "bg-brand-500" : "bg-warning-500"}`} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink-800">{item.title}</span>{item.description && <span className="mt-0.5 block text-xs text-ink-500">{item.description}</span>}</span>{item.href && <IconArrowRight className="h-4 w-4 text-ink-300" />}</>; return item.href ? <Link key={item.id} href={item.href} className="flex gap-3 px-4 py-3 hover:bg-ink-50">{content}</Link> : <div key={item.id} className="flex gap-3 px-4 py-3">{content}</div>; })}</div>;
}
