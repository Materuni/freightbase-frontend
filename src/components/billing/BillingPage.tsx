"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { DEFAULT_PAGE_SIZE } from "@/lib/useList";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import { Badge, Button, Card, RowActionButton, Select } from "@/components/primitives";
import { IconFile, IconInvoice, IconLayers } from "@/components/icons";
import { ListFilterBar, ListTabRibbon, FilterField, countActiveFilters } from "@/components/ListFiltersCollapse";
import { NumberedCell } from "@/components/NumberedCell";
import { Pagination } from "@/components/Pagination";
import { SearchableSelect } from "@/components/SearchableSelect";
import { ClientsOweCards } from "@/components/billing/ClientsOweCards";
import { PaymentsTab } from "@/components/billing/PaymentsTab";
import { RecordPaymentModal, type PaymentPreset } from "@/components/billing/RecordPaymentModal";
import {
  apiDetail, money, shortDate,
  type BillingInvoiceRow, type BillingKind, type BillingResponse, type BillingSourceRow, type BillingTab,
} from "@/components/billing/types";

const COPY = {
  clearance: {
    title: "Clearance Billing",
    subtitle: "Files still to invoice, what clients owe on clearance invoices, and what is paid.",
    endpoint: "/api/v1/clearance-billing/",
    sourceField: "clearance_file",
    sourceHref: (id: string) => `/clearance/${id}`,
    sourceColumn: "File",
    toInvoice: "Files to invoice",
    toInvoiceLabel: "on files not yet invoiced",
    search: "Search file number (406/2026), client, invoice or receipt…",
    empty: "Every file's agreed amount is on an invoice.",
    Icon: IconFile,
  },
  transport: {
    title: "Transport Billing",
    subtitle: "Trips still to invoice, what clients owe on trip invoices, and what is paid.",
    endpoint: "/api/v1/transport-billing/",
    sourceField: "trip",
    sourceHref: (id: string) => `/trips/${id}`,
    sourceColumn: "Trip",
    toInvoice: "Trips to invoice",
    toInvoiceLabel: "on trips not yet invoiced",
    search: "Search trip number (001/2026), client, invoice or receipt…",
    empty: "Every trip's quotation is on an invoice.",
    Icon: IconLayers,
  },
} as const;

/** How an invoice's state is shown: the badge styles the app already has. */
const STATE_BADGE: Record<BillingInvoiceRow["state"], string> = {
  draft: "draft", unpaid: "sent", part_paid: "partially_paid", overdue: "overdue", paid: "paid", cancelled: "cancelled",
};

const EMPTY_INVOICES: Record<Exclude<BillingTab, "to_invoice">, string> = {
  draft: "No draft invoices.",
  owed: "Nothing is owed on sent invoices.",
  overdue: "Nothing is overdue.",
  paid: "No paid invoices yet.",
  invoices: "No invoices yet.",
};

const THIS_YEAR = String(new Date().getFullYear());
const YEARS = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));

export function BillingPage({ kind }: { kind: BillingKind }) {
  const copy = COPY[kind];
  const canRaise = usePermissions((s) => s.isFinance || s.isOwnerOrHOD);
  const canSend = usePermissions((s) => s.isOwnerOrHOD);
  // Mirrors the API: recording client money is Finance only.
  const canRecord = usePermissions((s) => s.isFinance);

  const [tab, setTab] = useState<BillingTab | "payments">("to_invoice");
  const [payment, setPayment] = useState<{ mode: "receipt" | "credit"; preset: PaymentPreset | null } | null>(null);
  const [paymentsVersion, setPaymentsVersion] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [year, setYear] = useState(THIS_YEAR);
  const [client, setClient] = useState<{ value: string; label: string } | null>(null);
  const [currency, setCurrency] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyRow, setBusyRow] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string; href?: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useMemo(() => {
    // The Payments tab lists receipts itself; the counts and totals still come from here.
    const listTab = tab === "payments" ? "to_invoice" : tab;
    const params = new URLSearchParams({ tab: listTab, year, page: String(page), page_size: String(pageSize) });
    if (search) params.set("search", search);
    if (client) params.set("client", client.value);
    if (currency) params.set("currency", currency);
    return params.toString();
  }, [tab, year, page, pageSize, search, client, currency]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`${copy.endpoint}?${query}`);
      setData(response.data);
    } catch (e) {
      setError(apiDetail(e, "Couldn't load billing."));
    } finally {
      setLoading(false);
    }
  }, [copy.endpoint, query]);

  useEffect(() => { load(); }, [load]);

  function changeTab(next: string) {
    setTab(next as BillingTab | "payments");
    setPage(1);
    setNotice(null);
  }

  function clearFilters() {
    setYear(THIS_YEAR);
    setClient(null);
    setCurrency("");
    setPage(1);
  }

  async function makeDraft(row: BillingSourceRow) {
    setBusyRow(row.id);
    setNotice(null);
    try {
      const { data: invoice } = await api.post(`${copy.endpoint}make-draft/`, { [copy.sourceField]: row.id });
      setNotice({
        tone: "ok",
        text: `Draft invoice ${invoice.invoice_number} made for ${row.ref} — ${money(invoice.currency, invoice.total_amount)}.`,
        href: `/invoices/${invoice.id}`,
      });
      await load();
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, "Couldn't make the draft invoice.") });
    } finally {
      setBusyRow(null);
    }
  }

  async function markSent(row: BillingInvoiceRow) {
    setBusyRow(row.id);
    setNotice(null);
    try {
      await api.post(`/api/v1/invoices/${row.id}/send/`);
      setNotice({ tone: "ok", text: `${row.invoice_number} marked as sent.` });
      await load();
    } catch (e) {
      setNotice({ tone: "error", text: apiDetail(e, "Couldn't mark the invoice as sent.") });
    } finally {
      setBusyRow(null);
    }
  }

  function paymentDone(message: string) {
    setPayment(null);
    setNotice({ tone: "ok", text: message });
    setPaymentsVersion((n) => n + 1);
    load();
  }

  const counts = data?.counts;
  const tabs = [
    { key: "to_invoice", label: copy.toInvoice, count: counts?.to_invoice, tone: "orange" as const },
    { key: "draft", label: "Drafts", count: counts?.draft, tone: "ink" as const },
    { key: "owed", label: "Outstanding", count: counts?.owed, tone: "brand" as const },
    { key: "overdue", label: "Overdue", count: counts?.overdue, tone: "orange" as const },
    { key: "paid", label: "Paid", count: counts?.paid, tone: "green" as const },
    { key: "invoices", label: "All invoices", count: counts?.invoices, tone: "ink" as const },
    { key: "payments", label: "Payments" },
  ];
  const activeFilters = countActiveFilters({ year: year === THIS_YEAR ? "" : year, client: client?.value, currency });
  const rows = data && data.tab === tab ? data.results : [];
  const showSources = tab === "to_invoice";
  const columns = showSources ? 5 : 7;
  const Icon = copy.Icon;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconInvoice /></span>
            {copy.title}
          </h1>
          <p className="text-sm text-ink-500">{copy.subtitle}</p>
        </div>
        {canRecord && <Button onClick={() => setPayment({ mode: "receipt", preset: null })}>Record payment</Button>}
      </div>

      {data && <ClientsOweCards rows={data.summary} toInvoiceLabel={copy.toInvoiceLabel} />}

      {notice && (
        <p role="status" className={`mb-4 rounded-lg px-3 py-2 text-sm ${notice.tone === "ok" ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700"}`}>
          {notice.text}{" "}
          {notice.href && <Link href={notice.href} className="font-semibold underline">Open it</Link>}
        </p>
      )}
      {error && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}

      <Card className="overflow-visible">
        <ListFilterBar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder={copy.search}
          activeFilterCount={activeFilters}
          onClear={clearFilters}
          tabs={<ListTabRibbon items={tabs} value={tab} onChange={changeTab} />}
        >
          <FilterField label="Year">
            <Select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              <option value="all">All years</option>
            </Select>
          </FilterField>
          <SearchableSelect
            label="Client"
            placeholder="Type a client name…"
            value={client?.value ?? ""}
            onChange={(v, opt) => { setClient(v ? { value: v, label: opt?.label ?? "Selected client" } : null); setPage(1); }}
            endpoint="/api/v1/clients/"
            minSearchLength={1}
            mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
            formatLabel={formatClientName}
            initialOption={client}
            emptyHint="Type a client name to search…"
          />
          <FilterField label="Currency">
            <Select value={currency} onChange={(e) => { setCurrency(e.target.value); setPage(1); }}>
              <option value="">All</option>
              <option value="TZS">TZS</option>
              <option value="USD">USD</option>
              <option value="ZMW">ZMW</option>
            </Select>
          </FilterField>
        </ListFilterBar>

        {tab === "payments" ? (
          <PaymentsTab
            kind={kind} search={search} client={client?.value ?? ""} currency={currency}
            refreshKey={paymentsVersion} canRecord={canRecord}
            onApplyCredit={(preset) => setPayment({ mode: "credit", preset })}
            onChanged={paymentDone}
          />
        ) : (
        <>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                <th className="whitespace-nowrap px-4 py-3">{copy.sourceColumn}</th>
                {showSources ? (
                  <>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Agreed</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Invoiced</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Not invoiced</th>
                  </>
                ) : (
                  <>
                    <th className="whitespace-nowrap px-4 py-3">Invoice</th>
                    <th className="whitespace-nowrap px-4 py-3">Due</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Total</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Outstanding</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                  </>
                )}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && (
                <tr><td colSpan={columns} className="px-4 py-10 text-center text-ink-400">Loading…</td></tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={columns} className="px-4 py-10 text-center text-ink-400">
                  {showSources ? copy.empty : EMPTY_INVOICES[tab as keyof typeof EMPTY_INVOICES]}
                </td></tr>
              )}
              {rows.map((row) => row.kind === "invoice" ? (
                <tr key={row.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-4 py-3">
                    <NumberedCell
                      href={row.source_id ? copy.sourceHref(row.source_id) : `/invoices/${row.id}`}
                      number={row.ref} client={row.client_name} icon={<Icon />}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link href={`/invoices/${row.id}`} className="font-medium text-brand-600 hover:text-brand-700">{row.invoice_number}</Link>
                    <span className="block text-xs text-ink-500">{shortDate(row.invoice_date)}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-700">
                    {shortDate(row.due_date)}
                    {row.days_overdue > 0 && (
                      <span className="block text-xs text-error-600">{row.days_overdue} {row.days_overdue === 1 ? "day" : "days"} late</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-700">{money(row.currency, row.total_amount)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(row.currency, row.outstanding_amount)}</td>
                  <td className="whitespace-nowrap px-4 py-3"><Badge value={STATE_BADGE[row.state]} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {canRecord && Number(row.outstanding_amount) > 0 && row.state !== "draft" && (
                      <RowActionButton onClick={() => setPayment({
                        mode: "receipt",
                        preset: {
                          client: { value: row.client, label: formatClientName(row.client_name) || row.client_name || "Client" },
                          currency: row.currency, invoiceId: row.id,
                        },
                      })}>
                        Record payment
                      </RowActionButton>
                    )}
                    {row.state === "draft" && canSend && (
                      <RowActionButton onClick={() => markSent(row)} disabled={busyRow === row.id}>
                        {busyRow === row.id ? "Saving…" : "Mark as sent"}
                      </RowActionButton>
                    )}
                  </td>
                </tr>
              ) : (
                <tr key={row.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  <td className="px-4 py-3">
                    <NumberedCell href={copy.sourceHref(row.id)} number={row.ref} client={row.client_name} icon={<Icon />} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-700">{money(row.currency, row.agreed)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-ink-700">{money(row.currency, row.invoiced)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-ink-900">{money(row.currency, row.not_invoiced)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {canRaise && (
                      <RowActionButton onClick={() => makeDraft(row)} disabled={busyRow === row.id}>
                        {busyRow === row.id ? "Making…" : "Make draft invoice"}
                      </RowActionButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={data && data.tab === tab ? data.count : 0}
          onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
        </>
        )}
      </Card>

      <RecordPaymentModal
        open={payment !== null} mode={payment?.mode ?? "receipt"} kind={kind} preset={payment?.preset}
        onClose={() => setPayment(null)} onDone={paymentDone}
      />
    </div>
  );
}
