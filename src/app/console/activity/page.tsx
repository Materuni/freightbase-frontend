"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { consoleApi, apiError, ROLE_TONE } from "@/lib/console";
import { Card } from "@/components/primitives";
import { Pagination } from "@/components/Pagination";
import { PageTitle } from "@/components/console/bits";

interface Entry {
  id: string; action: string; summary: string; details: Record<string, unknown>; actor: { name: string; email: string } | null;
  actor_role: string; tenant: string | null; tenant_name: string | null; created_at: string;
}

export default function ConsoleActivity() {
  const [rows, setRows] = useState<Entry[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    consoleApi.get("/activity/", { params: { page, page_size: pageSize } })
      .then((r) => { setRows(r.data.results ?? []); setCount(r.data.count ?? 0); })
      .catch((e) => setError(apiError(e, "Couldn't load the activity log.")));
  }, [page, pageSize]);

  return (
    <div>
      <PageTitle title="Activity log" subtitle="Everything done in the console: who, what, and when. Nothing here can be edited or deleted." />
      {error && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
      <Card className="overflow-hidden p-0">
        <ul className="divide-y divide-ink-100">
          {rows.length === 0 && <li className="px-5 py-10 text-center text-sm text-ink-400">Nothing recorded yet.</li>}
          {rows.map((a) => (
            <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-sm text-ink-900">
                  {a.summary}
                  {a.tenant && a.tenant_name ? <> · <Link href={`/workspaces/${a.tenant}`} className="font-semibold text-brand-600 hover:text-brand-700">{a.tenant_name}</Link></> : null}
                </p>
                <p className="text-xs text-ink-500">
                  {a.actor ? `${a.actor.name} (${a.actor.email})` : "From the server"}
                  {typeof a.details?.reason === "string" && a.details.reason ? ` · “${a.details.reason}”` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {a.actor_role && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${ROLE_TONE[a.actor_role] ?? "bg-ink-100 text-ink-600"}`}>{a.actor_role}</span>}
                <span className="whitespace-nowrap text-xs tabular-nums text-ink-500">{new Date(a.created_at).toLocaleString("en-GB")}</span>
              </div>
            </li>
          ))}
        </ul>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>
    </div>
  );
}
