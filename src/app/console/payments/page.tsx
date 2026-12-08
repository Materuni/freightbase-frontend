"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { consoleApi, apiError, day, money, useCan } from "@/lib/console";
import { Button, Card } from "@/components/primitives";
import { Modal, ModalActions } from "@/components/Modal";
import { Pagination } from "@/components/Pagination";
import { ErrorNote, PageTitle } from "@/components/console/bits";

interface Payment {
  id: string; tenant: string; tenant_name: string; amount: string; currency: string; method_label: string;
  reference: string; paid_on: string; months: number; period_start: string | null; period_end: string | null;
  recorded_by: { name: string } | null; provider: string; provider_label: string; provider_reference: string; checkout: string | null;
}
interface Checkout {
  id: string; tenant: string; tenant_name: string; plan: string; months: number; amount: string; currency: string;
  provider_label: string; provider_reference: string; status: string; failure_reason: string; started_by: { name: string } | null;
  created_at: string; paid_at: string | null; last_checked_at: string | null; checks: number;
}
interface Event {
  id: string; source: string; event_type: string; verified: boolean; provider_reference: string; outcome: string;
  error: string; payload: Record<string, unknown>; created_at: string;
}
type Tab = "payments" | "checkouts" | "webhooks";

const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";
const STATUS_TONE: Record<string, string> = {
  paid: "bg-green-50 text-green-700", pending: "bg-blue-50 text-blue-700", failed: "bg-red-50 text-red-700", expired: "bg-ink-100 text-ink-600",
};
const OUTCOME_TONE = (o: string) => o.includes("paid") || o === "credited" ? "text-green-700" : o === "rejected" || o.includes("mismatch") ? "text-red-700" : "text-ink-600";
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

function Pill({ status }: { status: string }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_TONE[status] ?? "bg-ink-100 text-ink-700"}`}>{status}</span>;
}

export default function ConsolePayments() {
  const canCheck = useCan("record_payment");
  const [tab, setTab] = useState<Tab>("payments");
  const [rows, setRows] = useState<unknown[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [open, setOpen] = useState<(Checkout & { events: Event[] }) | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const url = tab === "payments" ? "/payments/" : tab === "checkouts" ? "/checkouts/" : "/webhooks/";
      const params: Record<string, unknown> = { page, page_size: pageSize, search: search.trim() || undefined };
      if (filter) params[tab === "payments" ? "source" : tab === "checkouts" ? "status" : "outcome"] = filter;
      consoleApi.get(url, { params })
        .then((r) => { setRows(r.data.results ?? []); setCount(r.data.count ?? 0); setError(null); })
        .catch((e) => setError(apiError(e, "Couldn't load.")))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [tab, search, filter, page, pageSize, reload]);

  function switchTab(t: Tab) { setTab(t); setFilter(""); setSearch(""); setPage(1); setRows([]); }

  async function openCheckout(id: string) {
    try { const { data } = await consoleApi.get(`/checkouts/${id}/`); setOpen(data); }
    catch (e) { setError(apiError(e, "Couldn't open the checkout.")); }
  }

  async function checkNow() {
    if (!open) return;
    setBusy(true);
    try { await consoleApi.post(`/checkouts/${open.id}/`); await openCheckout(open.id); setReload((n) => n + 1); }
    catch (e) { setError(apiError(e, "Couldn't reach the provider.")); }
    finally { setBusy(false); }
  }

  const filters: [string, string][] = tab === "payments" ? [["", "All"], ["manual", "Recorded by hand"], ["online", "Online"]]
    : tab === "checkouts" ? [["", "All"], ["paid", "Paid"], ["pending", "Waiting"], ["failed", "Failed"], ["expired", "Expired"]]
    : [["", "All"], ["rejected", "Rejected"], ["unknown_reference", "Unmatched"]];
  const empty = tab === "payments" ? "No payments recorded yet." : tab === "checkouts" ? "No online payment attempts yet." : "No messages from payment providers yet.";

  return (
    <div>
      <PageTitle title="Payments" subtitle="Subscription money: recorded by hand, or paid online and confirmed by the provider. Record a bank payment from the workspace's page." />
      <div className="mb-4 flex gap-1 border-b border-ink-200">
        {([["payments", "Payments"], ["checkouts", "Online checkouts"], ["webhooks", "Provider messages"]] as [Tab, string][]).map(([t, l]) => (
          <button key={t} type="button" onClick={() => switchTab(t)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${tab === t ? "border-brand-600 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-800"}`}>{l}</button>
        ))}
      </div>
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 px-4 py-3">
          {tab !== "webhooks" && (
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search workspace or reference…"
              className="h-9 w-72 rounded-lg border border-ink-200 bg-ink-50 px-3 text-sm outline-none focus:border-brand-500 focus:bg-white" />
          )}
          <div className="flex rounded-lg border border-ink-200 p-0.5 text-xs font-semibold">
            {filters.map(([v, l]) => (
              <button key={v} type="button" onClick={() => { setFilter(v); setPage(1); }}
                className={`rounded-md px-2.5 py-1.5 ${filter === v ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:text-ink-800"}`}>{l}</button>
            ))}
          </div>
        </div>
        {error && <div className="p-4"><ErrorNote>{error}</ErrorNote></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-ink-200 bg-ink-50">
              {tab === "payments" && <tr><th className={th}>Paid on</th><th className={th}>Workspace</th><th className={`${th} text-right`}>Amount</th><th className={th}>Method</th><th className={th}>Covers</th><th className={th}>Source</th></tr>}
              {tab === "checkouts" && <tr><th className={th}>Started</th><th className={th}>Workspace</th><th className={th}>Plan</th><th className={`${th} text-right`}>Amount</th><th className={th}>Status</th><th className={th}>Provider ref</th></tr>}
              {tab === "webhooks" && <tr><th className={th}>Received</th><th className={th}>Reference</th><th className={th}>Event</th><th className={th}>Signature</th><th className={th}>What we did</th></tr>}
            </thead>
            <tbody className="divide-y divide-ink-100">
              {loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">Loading…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-400">{empty}</td></tr>}
              {tab === "payments" && (rows as Payment[]).map((p) => (
                <tr key={p.id} className="hover:bg-ink-50/60">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{day(p.paid_on)}</td>
                  <td className="px-4 py-3"><Link href={`/workspaces/${p.tenant}`} className="font-semibold text-ink-900 hover:text-brand-600">{p.tenant_name}</Link></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(p.amount, p.currency)}</td>
                  <td className="px-4 py-3 text-ink-700">{p.method_label}{p.reference ? <span className="block text-xs text-ink-500">{p.reference}</span> : null}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{p.months} month{p.months === 1 ? "" : "s"}<span className="block text-xs text-ink-500">{day(p.period_start)} – {day(p.period_end)}</span></td>
                  <td className="px-4 py-3 text-ink-700">
                    {p.provider === "manual" ? <>By hand{p.recorded_by ? <span className="block text-xs text-ink-500">{p.recorded_by.name}</span> : null}</>
                      : <>{p.provider_label}{p.checkout ? <button type="button" onClick={() => openCheckout(p.checkout!)} className="block text-xs font-medium text-brand-600 hover:text-brand-700">{p.provider_reference}</button> : null}</>}
                  </td>
                </tr>
              ))}
              {tab === "checkouts" && (rows as Checkout[]).map((c) => (
                <tr key={c.id} className="cursor-pointer hover:bg-ink-50/60" onClick={() => openCheckout(c.id)}>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{when(c.created_at)}</td>
                  <td className="px-4 py-3 font-semibold text-ink-900">{c.tenant_name}<span className="block text-xs font-normal text-ink-500">{c.started_by?.name ?? ""}</span></td>
                  <td className="px-4 py-3 text-ink-700">{c.plan} · {c.months} mo</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(c.amount, c.currency)}</td>
                  <td className="px-4 py-3"><Pill status={c.status} />{c.failure_reason ? <span className="mt-0.5 block max-w-[220px] truncate text-xs text-ink-500" title={c.failure_reason}>{c.failure_reason}</span> : null}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-600">{c.provider_reference || "—"}<span className="block font-sans text-ink-400">{c.provider_label}</span></td>
                </tr>
              ))}
              {tab === "webhooks" && (rows as Event[]).map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-ink-700">{when(e.created_at)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-700">{e.provider_reference || "—"}</td>
                  <td className="px-4 py-3 text-ink-700">{e.event_type || "—"}</td>
                  <td className="px-4 py-3">{e.verified ? <span className="text-green-700">Valid</span> : <span className="text-red-700">Invalid{e.error ? ` · ${e.error}` : ""}</span>}</td>
                  <td className={`px-4 py-3 font-medium ${OUTCOME_TONE(e.outcome)}`}>{e.outcome.replace(/_/g, " ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} size="lg" title={open ? `${open.tenant_name} · ${money(open.amount, open.currency)}` : ""}
        subtitle={open ? `${open.plan}, ${open.months} month${open.months === 1 ? "" : "s"} · ${open.provider_label} ${open.provider_reference}` : undefined}>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-600">
              <Pill status={open.status} />
              <span>Started {when(open.created_at)}{open.started_by ? ` by ${open.started_by.name}` : ""}</span>
              {open.paid_at && <span>· Paid {when(open.paid_at)}</span>}
              <span>· Asked provider {open.checks}×{open.last_checked_at ? `, last ${when(open.last_checked_at)}` : ""}</span>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Everything the provider told us</p>
              {open.events.length === 0 ? <p className="text-sm text-ink-400">Nothing yet.</p> : (
                <ol className="space-y-2">
                  {open.events.map((e) => (
                    <li key={e.id} className="rounded-lg border border-ink-100 p-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-ink-800">{e.source === "webhook" ? "Webhook" : "Status check"}</span>
                        <span className="text-ink-500">{when(e.created_at)}</span>
                        {!e.verified && <span className="font-semibold text-red-700">unverified</span>}
                        <span className={`ml-auto font-semibold ${OUTCOME_TONE(e.outcome)}`}>{e.outcome.replace(/_/g, " ")}</span>
                      </div>
                      {e.error && <p className="mt-1 text-xs text-red-700">{e.error}</p>}
                      <pre className="mt-2 max-h-40 overflow-auto rounded bg-ink-50 p-2 text-[11px] leading-relaxed text-ink-700">{JSON.stringify(e.payload, null, 2)}</pre>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
        <ModalActions>
          {open && open.status !== "paid" && canCheck && <Button variant="secondary" loading={busy} onClick={checkNow}>Ask the provider now</Button>}
          <Button onClick={() => setOpen(null)}>Close</Button>
        </ModalActions>
      </Modal>
    </div>
  );
}
