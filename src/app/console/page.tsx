"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { consoleApi, money, day, relative, apiError } from "@/lib/console";
import { PageLoader } from "@/components/primitives";
import { PageTitle, Panel, Stat, StatePill } from "@/components/console/bits";

interface Row {
  id: string; name: string; subdomain: string; status: string; schema_status: string;
  subscription_status: string | null; plan_name: string; trial_ends_at: string | null; created_at: string;
  users: number; last_active: string | null;
}
interface Overview {
  workspaces: Record<string, number>;
  signups_by_week: { week: string; count: number }[];
  trials_ending: Row[];
  setup_problems: { id: string; name: string; schema_status: string; created_at: string }[];
  recent_signups: Row[];
  money?: {
    mrr: Record<string, string>;
    received_this_month: Record<string, string>;
    received_last_month: Record<string, string>;
    paying_workspaces: number;
  };
}

const perCurrency = (m: Record<string, string> | undefined) => {
  const entries = Object.entries(m ?? {});
  return entries.length ? entries.map(([c, v]) => money(v, c)).join(" · ") : money(0);
};

export default function ConsoleOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    consoleApi.get("/overview/").then((r) => setData(r.data)).catch((e) => setError(apiError(e, "Couldn't load the overview.")));
  }, []);

  if (error) return <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>;
  if (!data) return <PageLoader />;
  const w = data.workspaces;
  const maxWeek = Math.max(1, ...data.signups_by_week.map((s) => s.count));

  return (
    <div className="space-y-6">
      <PageTitle title="Overview" subtitle="How Shehena is doing: workspaces, revenue and what needs attention." />

      {data.money && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Monthly recurring revenue" value={perCurrency(data.money.mrr)} note={`${data.money.paying_workspaces} paying workspaces`} tone="text-brand-700" />
          <Stat label="Received this month" value={perCurrency(data.money.received_this_month)} note={`Last month ${perCurrency(data.money.received_last_month)}`} href="/payments" />
          <Stat label="New workspaces this month" value={w.new_this_month} note={`${w.total} in total`} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Paying" value={w.active} tone="text-green-700" href="/workspaces?status=active" />
        <Stat label="On trial" value={w.trialing} note={w.trial_ending_7d ? `${w.trial_ending_7d} ending this week` : undefined} tone="text-blue-700" href="/workspaces?status=trialing" />
        <Stat label="Trial ended, unpaid" value={w.expired_unpaid} tone={w.expired_unpaid ? "text-amber-700" : "text-ink-900"} href="/workspaces?status=expired" />
        <Stat label="Suspended" value={w.suspended} href="/workspaces?status=suspended" />
        <Stat label="Used in last 7 days" value={w.active_7d} note={`${w.active_30d} in last 30 days`} />
        <Stat label="Setup problems" value={w.setup_problems} tone={w.setup_problems ? "text-red-700" : "text-ink-900"} href="/workspaces?status=setup_problems" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Sign-ups per week" subtitle="Last 12 weeks">
          {data.signups_by_week.length === 0 ? (
            <p className="text-sm text-ink-500">No sign-ups in the last 12 weeks.</p>
          ) : (
            <div className="flex h-40 items-end gap-1.5">
              {data.signups_by_week.map((s) => (
                <div key={s.week} className="flex flex-1 flex-col items-center gap-1" title={`Week of ${day(s.week)}: ${s.count}`}>
                  <span className="text-[10px] font-semibold tabular-nums text-ink-500">{s.count}</span>
                  <div className="w-full rounded-t bg-brand-500/80" style={{ height: `${(s.count / maxWeek) * 120}px` }} />
                  <span className="text-[10px] text-ink-400">{new Date(s.week).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Trials ending this week" subtitle="Worth a call before they lapse" flush>
          {data.trials_ending.length === 0 ? (
            <p className="p-5 text-sm text-ink-500">No trials end in the next 7 days.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.trials_ending.map((t) => (
                <li key={t.id}>
                  <Link href={`/workspaces/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50/60">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-900">{t.name}</span>
                      <span className="block text-xs text-ink-500">{t.subdomain} · {t.users} users · last active {relative(t.last_active).toLowerCase()}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-amber-700">Ends {relative(t.trial_ends_at).toLowerCase()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Newest workspaces" flush action={<Link href="/workspaces" className="text-xs font-semibold text-brand-600 hover:text-brand-700">All workspaces →</Link>}>
          <ul className="divide-y divide-ink-100">
            {data.recent_signups.map((t) => (
              <li key={t.id}>
                <Link href={`/workspaces/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50/60">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink-900">{t.name}</span>
                    <span className="block text-xs text-ink-500">{t.subdomain} · signed up {relative(t.created_at).toLowerCase()}</span>
                  </span>
                  <StatePill w={t} />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Setup problems" subtitle="Workspaces whose database setup failed or never finished" flush>
          {data.setup_problems.length === 0 ? (
            <p className="p-5 text-sm text-ink-500">All workspaces finished setting up.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {data.setup_problems.map((t) => (
                <li key={t.id}>
                  <Link href={`/workspaces/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50/60">
                    <span className="block truncate text-sm font-semibold text-ink-900">{t.name}</span>
                    <span className="shrink-0 text-xs font-medium text-red-700">{t.schema_status === "failed" ? "Failed" : "Stuck"} · {day(t.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
