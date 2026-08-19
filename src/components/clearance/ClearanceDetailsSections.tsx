"use client";
import { useState, type ReactNode } from "react";
import { Badge, Button } from "@/components/primitives";
import { IconFile } from "@/components/icons";
import { downloadFile } from "@/lib/download";
import type { ClearanceFileDetail, ClearanceFileTransfer } from "./types";
import {
  copyText,
  formatClearanceDate,
  formatClearanceDateTime,
  formatMoneyField,
  personLabel,
  titleCase,
} from "./format";

function Section({ title, subtitle, icon, children }: { title: string; subtitle?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="border-b border-ink-200 px-6 py-4">
        <div className="flex items-center gap-3">
          {icon && <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>}
          <div>
            <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="p-6">{children}</div>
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

function ChassisField({ value }: { value: string | null | undefined }) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return <span className="text-sm text-ink-900">—</span>;
  return (
    <div className="max-h-48 overflow-auto whitespace-pre-wrap break-words text-sm text-ink-900">{trimmed}</div>
  );
}

export function ClearanceFileTransferTimeline({
  transfers,
  onTransfer,
}: {
  transfers: ClearanceFileTransfer[];
  onTransfer?: () => void;
}) {
  if (transfers.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-ink-500">
          No transfers yet. Declaration HOD assigns staff, staff submit back to HOD, then the file moves to Operations or Finance.
        </p>
        {onTransfer && <Button onClick={onTransfer}>Transfer file</Button>}
      </div>
    );
  }
  return (
    <ul className="-mb-6">
      {transfers.map((t, i) => (
        <li key={t.id}>
          <div className="relative pb-6">
            {i < transfers.length - 1 && (
              <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-ink-200" />
            )}
            <div className="relative flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-4 ring-white">
                →
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-medium text-ink-900">
                  {personLabel(t.from_user_name, t.from_user_email) === "—" ? "System" : personLabel(t.from_user_name, t.from_user_email)}
                  {" → "}
                  {personLabel(t.to_user_name, t.to_user_email)}
                </p>
                <p className="text-sm text-ink-500">{t.transfer_type}</p>
                {(t.from_department_name || t.to_department_name) && (
                  <p className="text-xs text-ink-400">
                    {t.from_department_name ?? "—"} → {t.to_department_name ?? "—"}
                  </p>
                )}
                {t.description && <p className="text-xs text-ink-500">{t.description}</p>}
                <time className="text-xs text-ink-400">{formatClearanceDateTime(t.created_at)}</time>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ClearanceFileDetailSections({
  file,
  onTransfer,
  onUpdateStatus,
}: {
  file: ClearanceFileDetail;
  onTransfer?: () => void;
  onUpdateStatus?: () => void;
}) {
  const holder = personLabel(
    file.transfers[0]?.to_user_name || file.assigned_to_name,
    file.transfers[0]?.to_user_email || file.assigned_to_email,
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_minmax(0,280px)]">
        <div className="min-w-0 space-y-6">
          <Section title="File information" icon={<IconFile />}>
            <dl className="divide-y divide-ink-100">
              <div className="grid grid-cols-1 gap-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-sm text-ink-500">Invoice number</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{file.client_invoice_number || "—"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-500">BL</dt>
                  <dd className="mt-1 flex min-w-0 flex-wrap items-start gap-1.5 text-sm font-medium text-ink-900">
                    <span className="min-w-0 break-words">{file.bl_number || "—"}</span>
                    {file.bl_number?.trim() ? <CopyButton text={file.bl_number} label="Copy bill of lading" /> : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-500">PAD</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{file.file_reference_pad || "—"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-500">TANSAD</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{file.file_reference_tansad || "—"}</dd>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 py-3 sm:grid-cols-[2fr_1fr_1fr]">
                <div>
                  <dt className="text-sm text-ink-500">Client</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{titleCase(file.client_name) || "—"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-500">CT</dt>
                  <dd className="mt-1 text-sm font-medium text-ink-900">{file.file_type_name || "—"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-ink-500">CsT</dt>
                  <dd className="mt-1 text-sm font-medium text-ink-900">{file.clearance_sub_type_name || "None"}</dd>
                </div>
              </div>
              {file.sub_client ? (
                <div className="py-3">
                  <dt className="text-sm text-ink-500">Client reference</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{titleCase(file.sub_client)}</dd>
                </div>
              ) : null}
              {file.other_reference ? (
                <div className="py-3">
                  <dt className="text-sm text-ink-500">Other reference</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-ink-900">{file.other_reference}</dd>
                </div>
              ) : null}
              <div className="py-3">
                <dt className="mb-2 text-sm text-ink-500">Container / chassis</dt>
                <dd><ChassisField value={file.container_or_chasis} /></dd>
              </div>
              <div className="py-3">
                <dt className="text-sm text-ink-500">File description</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-900">{titleCase(file.description) || "—"}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Transfer history">
            <ClearanceFileTransferTimeline transfers={file.transfers} onTransfer={onTransfer} />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Details">
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-ink-500">Created</p>
                <p className="mt-1 font-medium text-ink-900">{formatClearanceDate(file.created_at)}</p>
              </div>
              <div>
                <p className="text-ink-500">Updated</p>
                <p className="mt-1 font-medium text-ink-900">{formatClearanceDate(file.updated_at)}</p>
              </div>
              <div>
                <p className="text-ink-500">ETA</p>
                <p className="mt-1 font-medium text-ink-900">{formatClearanceDate(file.opened_date)}</p>
              </div>
              <div>
                <p className="text-ink-500">Current holder</p>
                <p className="mt-1 break-words font-medium text-ink-900">{holder === "—" ? "No one yet" : holder}</p>
              </div>
              <div>
                <p className="text-ink-500">Workflow status</p>
                <div className="mt-1"><Badge value={file.file_status} /></div>
              </div>
              <div>
                <p className="text-ink-500">Clearance status</p>
                <p className="mt-1 font-medium text-ink-900">{file.latest_clearance_status ?? "—"}</p>
              </div>
            </div>
          </Section>
        </div>
      </div>

      <Section title="Financial details" subtitle="For more details, please refer to the Financial Report.">
        <div className="-mx-6 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-y border-ink-200 bg-ink-50 text-left text-ink-500">
                <th className="px-6 py-3 font-medium">Agreed quote</th>
                <th className="px-6 py-3 font-medium">Agency fee + VAT(18%)</th>
                <th className="px-6 py-3 font-medium">Debt note</th>
                <th className="px-6 py-3 font-medium">Currency</th>
                <th className="px-6 py-3 font-medium">Estimated rate($)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-6 py-3 text-ink-800">{formatMoneyField(file.quotation_agreed)}</td>
                <td className="px-6 py-3 text-ink-800">{formatMoneyField(file.agency_fee)}</td>
                <td className="px-6 py-3 text-ink-800">{formatMoneyField(file.debt_note)}</td>
                <td className="px-6 py-3 text-ink-800">{file.currency || "—"}</td>
                <td className="px-6 py-3 text-ink-800">{file.dollar_rate != null && file.dollar_rate !== "" ? formatMoneyField(file.dollar_rate) : "—"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Status history" subtitle="Timeline of status changes for this clearance file">
        {file.operational_status_events.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-500">No status updates yet. Set a catalog status for the current lane before handing the file on.</p>
            {onUpdateStatus && <Button onClick={onUpdateStatus}>Update status</Button>}
          </div>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-y border-ink-200 bg-ink-50 text-left text-ink-500">
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">User</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {[...file.operational_status_events]
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .map((e) => (
                    <tr key={e.id} className="border-b border-ink-100 last:border-0">
                      <td className="px-6 py-3 font-medium text-ink-800">{titleCase(e.status_name) || e.status_name || "—"}</td>
                      <td className="px-6 py-3 text-ink-700">{personLabel(e.changed_by_name, e.changed_by_email)}</td>
                      <td className="px-6 py-3 text-ink-500">{formatClearanceDate(e.created_at)}</td>
                      <td className="max-w-[220px] truncate px-6 py-3 text-ink-500" title={e.rejection_notes || ""}>
                        {e.rejection_notes || "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {file.creation_documents?.length > 0 && (
        <Section title={`Creation intake documents (${file.creation_documents.length})`} subtitle="Documents captured when this clearance file was created.">
          <div className="space-y-2">
            {file.creation_documents.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => downloadFile(`/api/v1/clearance-file-creation-documents/${doc.id}/download/`, doc.original_filename)}
                className="flex w-full items-center justify-between rounded-lg border border-ink-200 bg-ink-50 px-4 py-3 text-left text-sm hover:bg-ink-100"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink-900">{doc.original_filename}</span>
                  <span className="text-xs text-ink-400">
                    {doc.file_size_display || "—"} · {formatClearanceDateTime(doc.created_at)}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-brand-600">Download</span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
