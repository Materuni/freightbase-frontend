"use client";

import { useEffect, useState } from "react";
import { IconCash, IconFile, IconTruck, IconUsers } from "@/components/icons";
import { LogoMark } from "@/components/Logo";

const FEATURES = [
  {
    title: "Know every client",
    description: "Keep contacts, jobs, documents, invoices and balances connected in one client record.",
    Icon: IconUsers,
    accent: "bg-brand-50 text-brand-700",
  },
  {
    title: "Move clearance work forward",
    description: "Follow every file from opening and customs processing through release and delivery.",
    Icon: IconFile,
    accent: "bg-sky-50 text-sky-700",
  },
  {
    title: "Coordinate fleet and trips",
    description: "Assign vehicles and drivers, then keep trip progress, fuel and expenses together.",
    Icon: IconTruck,
    accent: "bg-accent-50 text-accent-700",
  },
  {
    title: "Control operational cash",
    description: "Create cash requests, route approvals, record payments and reconcile branch deposits without losing the audit trail.",
    Icon: IconCash,
    accent: "bg-emerald-50 text-emerald-700",
  },
] as const;

export function WorkspaceSetupExperience({ compact = false }: { compact?: boolean }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % FEATURES.length), 4500);
    return () => window.clearInterval(timer);
  }, []);

  const feature = FEATURES[active];
  const FeatureIcon = feature.Icon;

  return (
    <section className={`mx-auto w-full text-center ${compact ? "max-w-lg py-2" : "max-w-2xl py-8"}`}>
      <div className="relative mx-auto w-fit">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-white shadow-lg ring-1 ring-brand-100">
          <span className="absolute inset-0 animate-ping rounded-[1.75rem] bg-brand-100 opacity-30" aria-hidden />
          <LogoMark className="relative h-11" />
        </div>
        <span className="absolute -right-3 -top-2 grid h-7 w-7 place-items-center rounded-full bg-accent-400 text-sm shadow-sm" aria-hidden>✦</span>
      </div>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink-900">Setting up your workspace…</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-500">
        While I prepare everything, tap through a few things Shehena can help your team manage.
      </p>

      <div className={`mt-7 rounded-2xl border border-ink-100 bg-white text-left shadow-sm ${compact ? "p-4" : "p-5 sm:p-6"}`}>
        <div className="flex items-start gap-4">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${feature.accent}`}>
            <FeatureIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-ink-900">{feature.title}</p>
            <p className="mt-1 text-sm leading-6 text-ink-500">{feature.description}</p>
          </div>
        </div>
        <div className="mt-5 flex gap-2" aria-label="Workspace feature previews">
          {FEATURES.map((item, index) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setActive(index)}
              className={`h-1.5 flex-1 rounded-full transition-colors ${index === active ? "bg-brand-500" : "bg-ink-100 hover:bg-ink-200"}`}
              aria-label={`Show ${item.title}`}
              aria-current={index === active ? "true" : undefined}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-ink-400">
        <span className="h-2 w-2 animate-pulse rounded-full bg-success-500" />
        Your setup continues automatically
      </div>
    </section>
  );
}
