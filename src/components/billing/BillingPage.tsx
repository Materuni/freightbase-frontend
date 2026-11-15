"use client";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { DEFAULT_PAGE_SIZE } from "@/lib/useList";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import { Button, Card, Checkbox, Field, Select } from "@/components/primitives";
import { IconInvoice } from "@/components/icons";
import { RECORD_KINDS } from "@/components/recordKinds";
import { ListFilterBar, ListTabRibbon, FilterField, countActiveFilters } from "@/components/ListFiltersCollapse";
import { ListCardHeader } from "@/components/ListCardHeader";
import { Pagination } from "@/components/Pagination";
import { SearchableSelect } from "@/components/SearchableSelect";
import { ConfirmActionDialog } from "@/components/ConfirmActionDialog";
import { EMPTY_PAYMENT_FILTERS, PAYMENT_METHODS, PaymentsTab, type ClientCredit, type PaymentFilters } from "@/components/billing/PaymentsTab";
import { RecordPaymentModal, type PaymentPreset } from "@/components/billing/RecordPaymentModal";
import { InvoiceStatusPill } from "@/components/billing/InvoiceStatusPill";
import {
  apiDetail, invoiceHref, shortDate,
  type BillingInvoiceRow, type BillingKind, type BillingResponse, type BillingSourceRow, type BillingTab,
} from "@/components/billing/types";

/* Thosmamis BillingPage: one page per department — invoices and what clients
   owe, records still to invoice, and client payments. Invoices are made
   automatically from each file's financials (each trip's quotation); this is
   where Finance works through them across files. */

const COPY = {
  clearance: {
    title: "Clearance Billing",
    endpoint: "/api/v1/clearance-billing/",
    sourceHref: (id: string) => `/clearance/${id}`,
    cell: "File / Client",
    yearNoun: "files",
    search: "Search file or client...",
    sentNote: "Once sent, an invoice is fixed: later changes to the financials go on a new invoice.",
    makeDetail: (n: number) => `A draft invoice is made from the financials of each of the ${n} files. Nothing is sent to clients.`,
  },
  transport: {
    title: "Transport Billing",
    endpoint: "/api/v1/transport-billing/",
    sourceHref: (id: string) => `/trips/${id}`,
    cell: "Trip / Client",
    yearNoun: "trips",
    search: "Search trip or client...",
    sentNote: "Once sent, an invoice is fixed: later changes to the quotation go on a new invoice.",
    makeDetail: (n: number) => `A draft invoice is made from the quotation of each of the ${n} trips. Nothing is sent to clients.`,
  },
} as const;

type PageTab = "invoices" | "owed" | "to_invoice" | "payments" | "no_financials";
const TABS: Array<{ key: PageTab; label: string }> = [
  { key: "invoices", label: "Invoices" },
  // Everything sent and still owed — unpaid, partially paid or overdue.
  { key: "owed", label: "Outstanding" },
  { key: "to_invoice", label: "Not invoiced" },
  { key: "payments", label: "Payments" },
  { key: "no_financials", label: "No financials" },
];
const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "unpaid", label: "Unpaid" },
  { value: "part_paid", label: "Partially paid" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "owed", label: "Outstanding (unpaid + partially paid)" },
];

const amount = (v: string | number | null | undefined, currency?: string) =>
  `${currency ? `${currency} ` : ""}${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const THIS_YEAR = String(new Date().getFullYear());
const YEARS = [0, 1, 2].map((i) => String(new Date().getFullYear() - i));
const th = "whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-ink-500";
const td = "px-4 py-3.5 align-top text-sm";

/** The file or trip a row is for -- its icon tile, number and client --
 *  in the shape the Clearance and Trips lists use (NumberedCell). */
function FileClient({ kind, href, number, client }: { kind: BillingKind; href: string; number: string | null; client: string | null }) {
  const record = kind === "clearance" ? RECORD_KINDS.clearance : RECORD_KINDS.trip;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${record.tile} [&>svg]:h-4 [&>svg]:w-4`} title={record.label} aria-hidden>
        <record.Icon />
      </span>
      <div className="min-w-0">
        <Link href={href} onClick={(e) => e.stopPropagation()}
          className="block whitespace-nowrap text-sm font-semibold text-ink-900 hover:text-brand-600">
          {number ?? "—"}
        </Link>
        {client ? (
          <span className="block max-w-[240px] truncate text-xs text-ink-500" title={client}>{formatClientName(client) || client}</span>
        ) : null}
      </div>
    </div>
  );
}

export function BillingPage({ kind }: { kind: BillingKind }) {
  const copy = COPY[kind];
  const router = useRouter();
  const canRaise = usePermissions((s) => s.isFinance || s.isOwnerOrHOD);
  const canSend = usePermissions((s) => s.isOwnerOrHOD);
  // Mirrors the API: recording client money is Finance only.
  const canRecord = usePermissions((s) => s.isFinance);

  const [tab, setTab] = useState<PageTab>("invoices");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [year, setYear] = useState(THIS_YEAR);
  const [client, setClient] = useState<{ value: string; label: string } | null>(null);
  const [currency, setCurrency] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [payment, setPayment] = useState<{ mode: "receipt" | "credit"; preset: PaymentPreset | null } | null>(null);
  const [paymentsVersion, setPaymentsVersion] = useState(0);
  const [payFilters, setPayFilters] = useState<PaymentFilters>(EMPTY_PAYMENT_FILTERS);
  const [credit, setCredit] = useState<ClientCredit[]>([]);
  const setPay = (patch: Partial<PaymentFilters>) => setPayFilters((f) => ({ ...f, ...patch }));

  // ?tab= opens a tab directly — the invoice page's Back uses it.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted && TABS.some((t) => t.key === wanted)) setTab(wanted as PageTab);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useMemo(() => {
    // Payments lists receipts itself; the counts and the owed line still come from here.
    const listTab: BillingTab = tab === "payments" ? "invoices" : tab;
    const params = new URLSearchParams({ tab: listTab, year, page: String(tab === "payments" ? 1 : page), page_size: String(tab === "payments" ? 1 : pageSize) });
    if (search) params.set("search", search);
    if (client) params.set("client", client.value);
    if (currency) params.set("currency", currency);
    if (tab === "invoices" && invoiceStatus) params.set("status", invoiceStatus);
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    return params.toString();
  }, [tab, year, page, pageSize, search, client, currency, invoiceStatus, range]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData((await api.get(`${copy.endpoint}?${query}`)).data);
    } catch (e) {
      setError(apiDetail(e, "Couldn't load billing."));
    } finally {
      setLoading(false);
    }
  }, [copy.endpoint, query]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => setSelected([]), [tab, year, client, currency, invoiceStatus, range, search, page]);

  function changeTab(next: string) {
    setTab(next as PageTab);
    setPage(1);
    setNotice(null);
  }
  function clearFilters() {
    setYear(THIS_YEAR); setClient(null); setCurrency(""); setInvoiceStatus(""); setRange({ from: "", to: "" }); setPage(1);
    setPayFilters(EMPTY_PAYMENT_FILTERS);
  }
  const rows = data && tab !== "payments" && (data.tab === tab || (tab === "invoices" && data.tab === "invoices")) ? data.results : [];
  const invoiceRows = rows.filter((r): r is BillingInvoiceRow => r.kind === "invoice");
  const sourceRows = rows.filter((r): r is BillingSourceRow => r.kind !== "invoice");

  // Not invoiced → make drafts; Invoices → send the ticked drafts.
  const bulk: "make" | "send" | null =
    tab === "to_invoice" && canRaise ? "make" : tab === "invoices" && canSend ? "send" : null;
  const selectable = bulk === "make"
    ? sourceRows.map((r) => r.id)
    : bulk === "send" ? invoiceRows.filter((r) => r.state === "draft").map((r) => r.id) : [];
  const allTicked = selectable.length > 0 && selectable.every((id) => selected.includes(id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function runBulk() {
    setBusy(true);
    try {
      if (bulk === "make") {
        const { data: res } = await api.post(`${copy.endpoint}make-drafts/`, { ids: selected });
        const skipped = res.skipped?.length ? ` ${res.skipped.length} skipped: ${res.skipped[0].detail}` : "";
        setNotice({ tone: "ok", text: `${res.made} draft invoice${res.made === 1 ? "" : "s"} made.${skipped}` });
      } else {
        const { data: res } = await api.post(`${copy.endpoint}mark-sent/`, { invoice_ids: selected });
        setNotice({ tone: "ok", text: `${res.sent} invoice${res.sent === 1 ? "" : "s"} marked as sent.` });
      }
      setConfirming(false);
      setSelected([]);
      await load();
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, "Couldn't complete the action.") });
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  function paymentDone(message: string) {
    setPayment(null);
    setNotice({ tone: "ok", text: message });
    setPaymentsVersion((n) => n + 1);
    void load();
  }

  const counts = data?.counts;
  const tabs = TABS
    .filter((t) => t.key !== "payments" || canRecord)
    .map((t) => ({ key: t.key, label: t.label, count: counts?.[t.key as keyof typeof counts] ?? 0 }));
  const activeFilters = tab === "payments"
    ? countActiveFilters({
      client: client?.value, currency, method: payFilters.method, range: payFilters.from || payFilters.to,
      credit: payFilters.creditOnly ? "1" : "", status: payFilters.status === "active" ? "" : payFilters.status,
    })
    : countActiveFilters({
      year: year === THIS_YEAR ? "" : year, client: client?.value, currency,
      status: tab === "invoices" ? invoiceStatus : "", range: range.from || range.to,
    });
  // Payments: which clients have money received but not yet on an invoice.
  const creditLine = credit.length ? (
    <>
      Unused client credit{" "}
      {credit.map((c, i) => (
        <Fragment key={`${c.client}-${c.currency}`}>
          {i > 0 ? <span className="mx-1.5 text-ink-300">·</span> : null}
          {formatClientName(c.client_name) || c.client_name}{" "}
          <span className="font-semibold tabular-nums text-ink-900">{amount(c.credit, c.currency)}</span>
        </Fragment>
      ))}
    </>
  ) : "Client payments, and what each was put on.";

  // One line under the title: what clients owe, and what of it is late.
  const owed = (data?.summary ?? []).map((s) => {
    const a = s.ageing ?? {};
    const late = ["d1_30", "d31_60", "d60_plus"].reduce((sum, k) => sum + Number(a[k as keyof typeof a] || 0), 0);
    return { cur: s.currency, total: Number(s.owed || 0), late, undated: Number(a.no_due_date || 0) };
  }).filter((o) => o.total > 0);
  const owedLine = owed.length ? (
    <>
      Outstanding from clients{" "}
      {owed.map((o, i) => (
        <Fragment key={o.cur}>
          {i > 0 ? <span className="mx-1.5 text-ink-300">·</span> : null}
          <span className="font-semibold tabular-nums text-ink-900">{amount(o.total, o.cur)}</span>
          {o.late > 0 ? <span className="ml-1 text-error-600">({amount(o.late)} past due)</span> : null}
          {o.undated > 0 ? <span className="ml-1 text-ink-500">({amount(o.undated)} without a due date)</span> : null}
        </Fragment>
      ))}
    </>
  ) : "Nothing outstanding from clients.";

  const openInvoice = (id: string) =>
    router.push(invoiceLink(id));
  const invoiceLink = (id: string) => invoiceHref(id, kind, { href: `/${kind === "clearance" ? "clearance" : "trips"}/billing?tab=${tab}`, label: copy.title });
  const isInvoiceTab = tab === "invoices" || tab === "owed";
  const columns = (bulk ? 1 : 0) + (isInvoiceTab ? 6 : 2);

  return (
    <div>
      {notice && (
        <p role="status" className={`mb-4 rounded-lg px-3 py-2 text-sm ${notice.tone === "ok" ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700"}`}>
          {notice.text}
        </p>
      )}

      <Card className="overflow-visible">
        <ListCardHeader
          title={copy.title} icon={<IconInvoice />}
          subtitle={tab === "payments" ? creditLine : owedLine}
          actions={
            <>
              {tab === "payments" && canRecord ? (
                <Button onClick={() => setPayment({ mode: "receipt", preset: null })}>Record payment</Button>
              ) : null}
              {bulk ? (
                <Button disabled={!selected.length} onClick={() => setConfirming(true)}>
                  {bulk === "make" ? "Make draft invoices" : "Mark as sent"}{selected.length ? ` (${selected.length})` : ""}
                </Button>
              ) : null}
            </>
          }
        />
        <ListFilterBar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder={tab === "payments" ? "Search receipt, client or bank reference..." : copy.search}
          activeFilterCount={activeFilters}
          onClear={clearFilters}
          tabs={<ListTabRibbon items={tabs} value={tab} onChange={changeTab} />}
        >
          {tab !== "payments" ? (
            <FilterField label="Year">
              <Select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
                {YEARS.map((y) => <option key={y} value={y}>{y} {copy.yearNoun}</option>)}
                <option value="all">All years</option>
              </Select>
            </FilterField>
          ) : null}
          <SearchableSelect
            label="Client" placeholder="Any client"
            value={client?.value ?? ""}
            onChange={(v, opt) => { setClient(v ? { value: v, label: opt?.label ?? "Selected client" } : null); setPage(1); }}
            endpoint="/api/v1/clients/" minSearchLength={1}
            mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
            formatLabel={formatClientName} initialOption={client}
            emptyHint="Type a client name to search…"
          />
          <FilterField label="Currency">
            <Select value={currency} onChange={(e) => { setCurrency(e.target.value); setPage(1); }}>
              <option value="">Any currency</option>
              <option value="USD">USD</option><option value="TZS">TZS</option><option value="ZMW">ZMW</option>
            </Select>
          </FilterField>
          {tab === "payments" ? (
            <>
              <FilterField label="Method">
                <Select value={payFilters.method} onChange={(e) => setPay({ method: e.target.value })}>
                  <option value="">Any method</option>
                  {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </Select>
              </FilterField>
              <Field label="Received from" type="date" value={payFilters.from} onChange={(e) => setPay({ from: e.target.value })} />
              <Field label="Received to" type="date" value={payFilters.to} onChange={(e) => setPay({ to: e.target.value })} />
              <FilterField label="Show">
                <Select value={payFilters.status} onChange={(e) => setPay({ status: e.target.value })}>
                  <option value="active">Received</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="all">All</option>
                </Select>
              </FilterField>
              <div className="flex items-end pb-2">
                <Checkbox label="Only payments with credit left" checked={payFilters.creditOnly} onChange={(e) => setPay({ creditOnly: e.target.checked })} />
              </div>
            </>
          ) : null}
          {isInvoiceTab ? (
            <>
              <Field label="Invoice date from" type="date" value={range.from} onChange={(e) => { setRange((r) => ({ ...r, from: e.target.value })); setPage(1); }} />
              <Field label="Invoice date to" type="date" value={range.to} onChange={(e) => { setRange((r) => ({ ...r, to: e.target.value })); setPage(1); }} />
            </>
          ) : null}
          {tab === "invoices" ? (
            <FilterField label="Status">
              <Select value={invoiceStatus} onChange={(e) => { setInvoiceStatus(e.target.value); setPage(1); }}>
                <option value="">Any status</option>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </FilterField>
          ) : null}
        </ListFilterBar>

        {tab === "payments" ? (
          <PaymentsTab
            kind={kind} search={search} client={client?.value ?? ""} currency={currency}
            filters={payFilters} onCredit={setCredit}
            refreshKey={paymentsVersion} canRecord={canRecord}
            onApplyCredit={(preset) => setPayment({ mode: "credit", preset })}
            onChanged={paymentDone}
          />
        ) : (
          <>
            {error && <p className="mx-4 my-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-ink-200 bg-ink-50">
                  <tr>
                    {bulk ? (
                      <th className="w-10 px-4 py-3">
                        <Checkbox aria-label="Tick all" checked={allTicked} disabled={!selectable.length}
                          indeterminate={!allTicked && selected.length > 0}
                          onChange={() => setSelected(allTicked ? [] : selectable)} />
                      </th>
                    ) : null}
                    <th className={th}>{copy.cell}</th>
                    {isInvoiceTab ? (
                      <>
                        <th className={th}>Due</th>
                        <th className={th}>Amount</th>
                        <th className={th}>Paid</th>
                        <th className={th}>Outstanding</th>
                        <th className={th}>Status</th>
                      </>
                    ) : tab === "to_invoice" ? (
                      <th className={th}>To invoice</th>
                    ) : (
                      <th className={th}>Stage</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {loading && rows.length === 0 && (
                    <tr><td colSpan={columns} className="px-4 py-10 text-center text-sm text-ink-400">Loading…</td></tr>
                  )}
                  {!loading && !error && rows.length === 0 && (
                    <tr><td colSpan={columns} className="px-4 py-10 text-center text-sm text-ink-400">Nothing here</td></tr>
                  )}
                  {isInvoiceTab ? invoiceRows.map((r) => {
                    const owing = Number(r.outstanding_amount) > 0;
                    const canTick = bulk === "send" && r.state === "draft";
                    return (
                      <tr key={r.id} onClick={() => openInvoice(r.id)}
                        className="cursor-pointer border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                        {bulk ? (
                          <td className="w-10 px-4 py-3.5 align-top" onClick={(e) => e.stopPropagation()}>
                            {canTick ? <Checkbox aria-label={`Tick ${r.invoice_number}`} checked={selected.includes(r.id)} onChange={() => toggle(r.id)} /> : null}
                          </td>
                        ) : null}
                        <td className={td}>
                          <div title={r.invoice_number}><FileClient kind={kind} href={invoiceLink(r.id)} number={r.ref ?? r.invoice_number} client={r.client_name} /></div>
                        </td>
                        <td className={`${td} whitespace-nowrap`}>
                          {r.due_date ? <span className="tabular-nums text-ink-700">{shortDate(r.due_date)}</span>
                            : <span className="text-ink-400" title="Finance sets the due date on the invoice">Not set</span>}
                          {r.days_overdue > 0 ? <span className="block text-[11px] font-medium text-error-600">{r.days_overdue} days late</span> : null}
                        </td>
                        <td className={`${td} whitespace-nowrap tabular-nums text-ink-800`}>{amount(r.total_amount, r.currency)}</td>
                        <td className={`${td} whitespace-nowrap tabular-nums text-ink-800`}>{amount(r.paid_amount)}</td>
                        <td className={`${td} whitespace-nowrap font-semibold tabular-nums ${owing ? "text-warning-700" : "text-ink-800"}`}>{amount(r.outstanding_amount)}</td>
                        <td className={td}><InvoiceStatusPill status={r.state} paid={r.paid_amount} total={r.total_amount} /></td>
                      </tr>
                    );
                  }) : sourceRows.map((r) => (
                    <tr key={r.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                      {bulk ? (
                        <td className="w-10 px-4 py-3.5 align-top">
                          <Checkbox aria-label={`Tick ${r.ref}`} checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />
                        </td>
                      ) : null}
                      <td className={td}><FileClient kind={kind} href={copy.sourceHref(r.id)} number={r.ref} client={r.client_name} /></td>
                      {tab === "to_invoice" ? (
                        <td className={td}>
                          <span className="font-semibold tabular-nums text-ink-900">{amount(r.not_invoiced, r.currency)}</span>
                          {/* Only when part is already invoiced; otherwise it equals the agreed amount. */}
                          {Number(r.invoiced) > 0 ? <span className="block text-xs text-ink-500">of {amount(r.agreed)} agreed</span> : null}
                        </td>
                      ) : (
                        <td className={`${td} text-ink-700`}>{r.stage || "—"}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={pageSize} count={data && data.tab === (tab as string) ? data.count : 0}
              onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
          </>
        )}
      </Card>

      <RecordPaymentModal
        open={payment !== null} mode={payment?.mode ?? "receipt"} kind={kind} preset={payment?.preset}
        onClose={() => setPayment(null)} onDone={paymentDone}
      />

      <ConfirmActionDialog
        open={confirming}
        onClose={() => !busy && setConfirming(false)}
        onConfirm={() => void runBulk()}
        loading={busy}
        title={bulk === "make" ? "Make draft invoices" : "Mark invoices as sent"}
        subtitle={bulk === "make" ? copy.makeDetail(selected.length) : `${selected.length} invoices are marked as sent. ${copy.sentNote}`}
        question="Continue?"
        confirmLabel={bulk === "make" ? "Make drafts" : "Mark as sent"}
      />
    </div>
  );
}
