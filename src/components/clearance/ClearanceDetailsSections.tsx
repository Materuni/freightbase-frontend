"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { IconFile, IconRevenue } from "@/components/icons";
import { downloadFile } from "@/lib/download";
import { DocumentList } from "@/components/DocumentList";
import type { ClearanceFileDetail, ClearanceFileTransfer } from "./types";
import {
  copyText,
  formatClearanceDate,
  formatClearanceDateTime,
  formatClearanceMoney,
  formatMoneyField,
  personLabel,
  titleCase,
} from "./format";
import { moneyNum, type ClearanceMoneySummary } from "./clearanceMoney";
import { formatClientName } from "@/lib/textFormatting";

/* Layout follows Thosmamis' ClearanceFileDetails page: a two-column grid
   (File information + Transfer history | Details), then full-width
   Financial details, Expenses (with fuel), Status history and documents.
   Empty sections only say so; actions live in the page header. */

const svg = (d: string, cls = "h-5 w-5") => (
  <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);
const ICON = {
  info: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  refresh: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  note: "M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z",
  clipboard: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  transfer: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
  paperclip: "M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13",
};

/** Card with Thosmamis' header: tinted icon tile, title, optional helper and action. */
function Card({ title, subtitle, icon, tone, action, headerClassName = "", bodyClassName = "p-6", children }: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  tone?: string;
  action?: ReactNode;
  headerClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className={`border-b border-ink-200 px-6 py-4 ${headerClassName}`}>
        <div className="flex items-center gap-3">
          {icon && (
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&>svg]:h-5 [&>svg]:w-5 ${tone ?? "bg-brand-50 text-brand-600"}`}>
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

function EmptyState({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-100 text-ink-400">
        {svg(icon, "h-7 w-7")}
      </span>
      <p className="text-sm text-ink-500">{children}</p>
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  if (!text.trim()) return null;
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={() => {
        copyText(text.trim()).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        }).catch(() => {});
      }}
      className="shrink-0 rounded p-0.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
    >
      {copied ? (
        <span className="px-0.5 text-[10px] font-semibold text-success-700">Copied</span>
      ) : (
        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  );
}

function InfoCell({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 px-6 py-4 ${className}`}>
      <dt className="text-sm font-medium text-ink-500">{label}</dt>
      <dd className="mt-1 min-w-0 break-words text-sm font-medium text-ink-900">{children}</dd>
    </div>
  );
}

/* ── Container / chassis (Thosmamis ClearanceContainerChassisField) ─
   The numbers in a soft box with a copy button in its corner; the box only
   scrolls (thin scrollbar) when the list is longer than it, so a short list
   never shows an empty scrollbar. */
function ContainerChassisField({ value }: { value: string | null | undefined }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [needsScroll, setNeedsScroll] = useState(false);
  const trimmed = value?.trim() ?? "";

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || !trimmed) { setNeedsScroll(false); return; }
    const measure = () => {
      const node = innerRef.current;
      if (!node) return;
      const prevMax = node.style.maxHeight;
      const prevOverflow = node.style.overflow;
      node.style.maxHeight = "9rem";
      node.style.overflow = "hidden";
      const overflow = node.scrollHeight > node.clientHeight + 1;
      node.style.maxHeight = prevMax;
      node.style.overflow = prevOverflow;
      setNeedsScroll(overflow);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [trimmed]);

  // One number per line or comma-separated: show them as typed.
  const count = trimmed ? trimmed.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).length : 0;

  return (
    <div className="relative overflow-hidden rounded-lg bg-ink-50 ring-1 ring-ink-200/80">
      <div
        ref={innerRef}
        className={`overflow-x-hidden pl-4 pr-1 pt-3 text-sm leading-relaxed ${trimmed ? "pb-10" : "pb-3"} ${needsScroll ? "chassis-scroll max-h-36 overflow-y-auto" : ""}`}
      >
        <p className="whitespace-pre-wrap break-words pr-1 text-ink-900">{trimmed || "—"}</p>
      </div>
      {trimmed ? (
        <div className="absolute bottom-2 left-4 right-1.5 z-10 flex items-center justify-between gap-2">
          {count > 1 ? <span className="bg-ink-50/95 text-[11px] font-medium text-ink-500">{count} numbers</span> : <span />}
          <span className="rounded-md bg-ink-50/95 p-0.5 shadow-sm ring-1 ring-ink-200/60 backdrop-blur-sm">
            <CopyButton text={trimmed} label="Copy container / chassis" />
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ── File information ──────────────────────────────────────────── */
function FileInformationCard({ file }: { file: ClearanceFileDetail }) {
  return (
    <Card title="File information" icon={<IconFile />} tone="bg-brand-50 text-brand-600" bodyClassName="">
      <dl className="divide-y divide-ink-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
          <InfoCell label="Client invoice number" className="lg:col-span-3">{file.client_invoice_number || "—"}</InfoCell>
          <div className="min-w-0 px-6 py-4 lg:col-span-4">
            <dt className="text-sm font-medium text-ink-500">BL</dt>
            <dd className="mt-1 flex min-w-0 flex-wrap items-start gap-x-1.5 gap-y-1 text-sm font-medium leading-snug text-ink-900">
              <span className="min-w-0 break-words">{file.bl_number || "—"}</span>
              {file.bl_number?.trim() ? <CopyButton text={file.bl_number} label="Copy bill of lading" /> : null}
            </dd>
          </div>
          <InfoCell label="PAD" className="lg:col-span-2">{file.file_reference_pad || "—"}</InfoCell>
          <InfoCell label="TANSAD" className="lg:col-span-3">{file.file_reference_tansad || "—"}</InfoCell>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr]">
          <InfoCell label="Client">
            {file.client && file.client_name
              ? <Link href={`/clients/${file.client}`} className="text-brand-600 hover:text-brand-700">{formatClientName(file.client_name)}</Link>
              : formatClientName(file.client_name) || "—"}
          </InfoCell>
          <InfoCell label="CT">{file.file_type_name || "—"}</InfoCell>
          <InfoCell label="CsT">{file.clearance_sub_type_name || "None"}</InfoCell>
        </div>
        {file.sub_client ? <InfoCell label="Sub client">{formatClientName(file.sub_client)}</InfoCell> : null}
        {file.other_reference ? <InfoCell label="Other reference">{file.other_reference}</InfoCell> : null}
        <div className="px-6 py-4">
          <dt className="mb-2 text-sm font-medium text-ink-500">Containers / chassis</dt>
          <dd><ContainerChassisField value={file.container_or_chasis} /></dd>
        </div>
        <div className="px-6 py-4">
          <dt className="text-sm font-medium text-ink-500">Goods description</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-900">{titleCase(file.description) || "—"}</dd>
        </div>
      </dl>
    </Card>
  );
}

/* ── Transfer history ──────────────────────────────────────────── */
export function ClearanceFileTransferTimeline({ transfers }: { transfers: ClearanceFileTransfer[] }) {
  const sorted = [...transfers].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  if (sorted.length === 0) return <p className="text-sm text-ink-500">No transfers yet</p>;
  return (
    <ul className="-mb-8">
      {sorted.map((t, i) => {
        const from = personLabel(t.from_user_name, t.from_user_email);
        return (
          <li key={t.id}>
            <div className="relative pb-8">
              {i < sorted.length - 1 && <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-ink-200" />}
              <div className="relative flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-8 ring-white">
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6h1v1H1v-1a6 6 0 016-6z" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <p className="text-sm font-medium text-ink-900">
                    {from === "—" ? "System" : from} → {personLabel(t.to_user_name, t.to_user_email)}
                  </p>
                  <p className="text-sm text-ink-500">{t.transfer_type}</p>
                  {t.description && <p className="text-xs text-ink-500">{t.description}</p>}
                  {t.from_department_name && <p className="text-xs text-ink-400">{t.from_department_name}</p>}
                  <time className="text-xs text-ink-400">{formatClearanceDateTime(t.created_at)}</time>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Details sidebar ───────────────────────────────────────────── */
function DetailRow({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-500">{svg(icon, "h-4 w-4")}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-500">{label}</p>
        <p className="mt-1 break-words text-sm text-ink-900">{children}</p>
      </div>
    </div>
  );
}

function DetailsCard({ file }: { file: ClearanceFileDetail }) {
  const holder = personLabel(
    file.transfers[0]?.to_user_name || file.assigned_to_name,
    file.transfers[0]?.to_user_email || file.assigned_to_email,
  );
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="border-b border-ink-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink-100 text-ink-600">{svg(ICON.info)}</span>
          <h2 className="text-base font-semibold text-ink-900">Details</h2>
        </div>
      </div>
      <div className="space-y-4 p-4">
        <DetailRow icon={ICON.clock} label="Created">
          {formatClearanceDate(file.created_at)}
          {file.created_by_name ? <span className="block text-xs text-ink-500">by {file.created_by_name}</span> : null}
        </DetailRow>
        <DetailRow icon={ICON.refresh} label="Updated">
          {formatClearanceDate(file.updated_at)}
          {file.updated_by_name ? <span className="block text-xs text-ink-500">by {file.updated_by_name}</span> : null}
        </DetailRow>
        <DetailRow icon={ICON.calendar} label="ETA">{formatClearanceDate(file.opened_date)}</DetailRow>
        <DetailRow icon={ICON.calendar} label="Vessel arrived">{file.vessel_arrived_on ? formatClearanceDate(file.vessel_arrived_on) : "Not yet"}</DetailRow>
        <DetailRow icon={ICON.check} label="Clearance status">{titleCase(file.latest_clearance_status) || "—"}</DetailRow>
        {holder !== "—" && <DetailRow icon={ICON.user} label="Current holder">{holder}</DetailRow>}
      </div>
    </div>
  );
}

/* ── Financial details ─────────────────────────────────────────── */
/** The same amount in the other currency at the file's rate, e.g. "(TZS 2,750,000)". */
function converted(value: number, currency: string, rate: number) {
  if (!(rate > 0) || !value) return "";
  if (currency === "USD") return `(TZS ${Math.round(value * rate).toLocaleString()})`;
  if (currency === "TZS") return `(USD ${formatMoneyField(value / rate)})`;
  return "";
}

function ClearanceFinancialsCard({ file, summary, summaryLoading, onEdit }: {
  file: ClearanceFileDetail;
  summary: ClearanceMoneySummary | null;
  summaryLoading: boolean;
  onEdit?: () => void;
}) {
  const cur = file.currency || "USD";
  const rate = moneyNum(file.dollar_rate);
  const recorded = [file.quotation_agreed, file.agency_fee, file.debt_note].some((v) => moneyNum(v) > 0);
  const fee = moneyNum(file.agency_fee);
  const feeHint = fee > 0 ? `${formatMoneyField(fee / 1.18)} + VAT ${formatMoneyField(fee - fee / 1.18)}` : "";
  const tiles: [string, string, string][] = [
    ["Agreed quote", `${cur} ${formatMoneyField(file.quotation_agreed)}`, ""],
    ["Agency fee", `${cur} ${formatMoneyField(file.agency_fee)}`, feeHint],
    ["Debt note", `${cur} ${formatMoneyField(file.debt_note)}`, ""],
    ["Exchange rate", rate > 0 ? `${rate.toLocaleString()} TZS / USD` : "—", ""],
  ];
  const editButton = onEdit ? (
    <button
      type="button"
      onClick={onEdit}
      title={recorded ? "Edit financials" : "Record financials"}
      aria-label={recorded ? "Edit financials" : "Record financials"}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink-200 text-ink-500 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
    >
      {svg(recorded ? "M4 20h4l10.2-10.2a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4 16v4z" : "M12 5v14M5 12h14", "h-4 w-4")}
    </button>
  ) : null;

  return (
    <Card
      title="Financial details"
      icon={<IconRevenue />}
      tone="bg-success-50 text-success-600"
      subtitle={recorded ? `What the client is billed, in ${cur}.` : "Not recorded yet."}
      action={editButton}
      bodyClassName=""
    >
      {!recorded ? (
        onEdit ? (
          <button type="button" onClick={onEdit} className="flex w-full items-center gap-3 px-6 py-5 text-left text-sm text-ink-500 transition hover:bg-ink-50">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-ink-300 text-ink-400">
              {svg("M12 5v14M5 12h14", "h-4 w-4")}
            </span>
            <span>
              <span className="font-medium text-ink-700">Record financials</span>
              <span className="block text-xs">Agreed quote, agency fee and rate</span>
            </span>
          </button>
        ) : (
          <p className="px-6 py-5 text-sm text-ink-500">Finance records the agreed quote, agency fee and rate.</p>
        )
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-6 py-5 md:grid-cols-4">
            {tiles.map(([label, value, hint]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs font-medium text-ink-500">{label}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-ink-900">{value}</dd>
                {hint ? <dd className="text-[11px] tabular-nums text-ink-500">{hint}</dd> : null}
              </div>
            ))}
          </dl>
          {summary ? (
            <div className="grid grid-cols-3 gap-4 border-t border-ink-200 bg-ink-50/80 px-6 py-4">
              {([
                ["Billed", summary.billed, "text-ink-900"],
                ["Spent so far", summary.spent, "text-ink-900"],
                ["Gross profit", summary.profit, summary.profit < 0 ? "text-error-600" : "text-success-600"],
              ] as const).map(([label, value, tone]) => (
                <div key={label} className="min-w-0">
                  <p className="text-xs font-medium text-ink-500">{label}</p>
                  <p className={`mt-1 text-sm font-semibold tabular-nums ${tone}`}>
                    {summaryLoading && label !== "Billed" ? "…" : formatClearanceMoney(value, summary.currency)}
                    {!summaryLoading && converted(value, summary.currency, rate) ? (
                      <span className="ml-1.5 text-xs font-normal text-ink-500">{converted(value, summary.currency, rate)}</span>
                    ) : null}
                  </p>
                  {label === "Gross profit" && !summaryLoading && summary.billed > 0 ? (
                    <p className="text-[11px] tabular-nums text-ink-500">{((summary.profit / summary.billed) * 100).toFixed(1)}% margin</p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          {summary?.missingRate ? (
            <p className="border-t border-ink-100 px-6 py-2.5 text-xs text-warning-700">
              Some spending is in {summary.currency === "USD" ? "TZS" : "USD"} and the file has no exchange rate, so it isn&apos;t counted in Spent so far.
            </p>
          ) : null}
          <p className="border-t border-ink-100 px-6 py-2.5 text-[11px] text-ink-500">
            Spent so far counts paid cash requests and issued fuel. For the full breakdown, see the Financial report.
          </p>
        </>
      )}
    </Card>
  );
}

/* ── Status history ────────────────────────────────────────────── */
function statusTone(name: string) {
  const s = name.toUpperCase();
  if (/REJECTED|CANCELLED/.test(s)) return "text-error-600";
  if (/DELIVERED|RELEASED|ACCEPTED|ISSUED|APPROVED|COMPLETE/.test(s)) return "text-success-600";
  if (/PENDING|TO LODGE|ASSESSMENT|SUBMITTED/.test(s)) return "text-warning-600";
  return "text-ink-600";
}

function StatusHistoryCard({ file }: { file: ClearanceFileDetail }) {
  const events = [...file.operational_status_events].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const head = (icon: string, label: string) => (
    <th className="px-4 py-3 text-left text-sm font-medium text-ink-600">
      <span className="inline-flex items-center gap-2"><span className="text-ink-400">{svg(icon, "h-4 w-4")}</span>{label}</span>
    </th>
  );
  return (
    <Card
      title="Status history"
      subtitle={<span className="text-xs">Timeline of status changes for this clearance file</span>}
      icon={svg(ICON.clock)}
      tone="bg-deep-500/10 text-deep-600"
      headerClassName="bg-gradient-to-r from-ink-50 to-white"
      bodyClassName="overflow-x-auto"
    >
      {events.length === 0 ? (
        <EmptyState icon={ICON.clipboard}>No status updates yet</EmptyState>
      ) : (
        <table className="min-w-full divide-y divide-ink-200">
          <thead className="bg-ink-50/80">
            <tr>{head(ICON.check, "Status")}{head(ICON.user, "User")}{head(ICON.calendar, "Date")}{head(ICON.note, "Notes")}</tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {events.map((e) => {
              const label = titleCase(e.status_name) || e.status_name || "—";
              const user = personLabel(e.changed_by_name, e.changed_by_email);
              return (
                <tr key={e.id} className="transition-colors hover:bg-ink-50/80">
                  <td className="max-w-[20rem] px-4 py-3">
                    <span className={`inline-flex min-w-0 items-center gap-2 text-sm font-medium ${statusTone(e.status_name || "")}`} title={label}>
                      {svg(ICON.check, "h-4 w-4 shrink-0")}
                      <span className="truncate">{label}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 text-sm text-ink-700">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-500">
                        {(user === "—" ? "?" : user[0]).toUpperCase()}
                      </span>
                      {user}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-ink-600">
                      <span className="text-ink-400">{svg(ICON.clock, "h-4 w-4")}</span>
                      {formatClearanceDate(e.created_at)}
                    </span>
                  </td>
                  <td className="max-w-[220px] px-4 py-3">
                    {e.rejection_notes ? (
                      <span className="inline-flex items-center gap-2 text-sm text-ink-600" title={e.rejection_notes}>
                        <span className="text-warning-500">{svg(ICON.note, "h-4 w-4 shrink-0")}</span>
                        <span className="truncate">{e.rejection_notes}</span>
                      </span>
                    ) : (
                      <span className="text-sm text-ink-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}

/* ── Creation intake documents ─────────────────────────────────── */
function CreationDocumentsCard({ file }: { file: ClearanceFileDetail }) {
  if (!file.creation_documents?.length) return null;
  return (
    <Card
      title={`Creation intake documents (${file.creation_documents.length})`}
      subtitle="Documents captured when this clearance file was created."
      icon={svg(ICON.paperclip)}
      tone="bg-ink-100 text-ink-600"
    >
      <DocumentList
        documents={file.creation_documents.map((doc) => ({
          id: doc.id,
          original_filename: doc.original_filename,
          file_size_display: doc.file_size_display,
          created_at: doc.created_at,
          uploaded_by: doc.uploaded_by_email,
        }))}
        onDownload={(doc) => downloadFile(`/api/v1/clearance-file-creation-documents/${doc.id}/download/`, doc.original_filename)}
      />
    </Card>
  );
}

/* ── Page body ─────────────────────────────────────────────────── */
export function ClearanceFileDetailSections({
  file,
  moneySummary,
  moneyLoading,
  onEditFinancials,
  expenses,
  invoices,
}: {
  file: ClearanceFileDetail;
  moneySummary: ClearanceMoneySummary | null;
  moneyLoading: boolean;
  /** Present when the user may record financials (Finance / owner / admin). */
  onEditFinancials?: () => void;
  /** The Expenses & financials card, placed after Financial details as in Thosmamis. */
  expenses?: ReactNode;
  /** Invoices & payments, right under Financial details: the invoices are made from them. */
  invoices?: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="min-w-0 space-y-6">
          <FileInformationCard file={file} />
          <Card title="Transfer history" icon={svg(ICON.transfer)} tone="bg-brand-50 text-brand-600">
            <ClearanceFileTransferTimeline transfers={file.transfers} />
          </Card>
        </div>
        <div className="min-w-0 space-y-6">
          <DetailsCard file={file} />
        </div>
      </div>

      <ClearanceFinancialsCard file={file} summary={moneySummary} summaryLoading={moneyLoading} onEdit={onEditFinancials} />

      {invoices}

      {expenses}

      <StatusHistoryCard file={file} />

      <CreationDocumentsCard file={file} />
    </div>
  );
}
