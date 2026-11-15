"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconFile } from "@/components/icons";
import type { ClearanceFileDetail } from "./types";
import { FILE_STATUS_WORDS, fileStatusLabel, personLabel, titleCase } from "./format";
import { formatClientName } from "@/lib/textFormatting";

/* Header in the shape of Thosmamis' clearance file page: back link, the file
   reference with its status pill, and the actions on the right -- plus a meta
   line (status, clearance type, latest clearance status). The client sits
   in the title, as big as the file number; its link is in File information. */

const PILL = {
  waiting: "bg-warning-50 text-warning-700 ring-warning-100",
  done: "bg-success-50 text-success-700 ring-success-100",
  gone: "bg-error-50 text-error-700 ring-error-100",
  work: "bg-brand-50 text-brand-700 ring-brand-100",
} as const;

function StatusPill({ file }: { file: ClearanceFileDetail }) {
  const words = FILE_STATUS_WORDS[file.file_status];
  const tone = PILL[words?.tone ?? "work"];
  const holder = personLabel(file.transfers[0]?.to_user_name || file.assigned_to_name, file.transfers[0]?.to_user_email || file.assigned_to_email);
  const who = words?.withPerson && holder !== "—" ? `${words.withPerson} ${holder}` : "";
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone}`}
      title={who ? `${fileStatusLabel(file.file_status)} — ${who}` : fileStatusLabel(file.file_status)}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
      <span className="truncate">{fileStatusLabel(file.file_status)}</span>
      {who && <span className="truncate font-medium opacity-80">· {who}</span>}
    </span>
  );
}

function Meta({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-ink-600" title={label}>
      {icon && <span className="shrink-0 text-ink-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

const Dot = () => <span aria-hidden className="hidden h-1 w-1 shrink-0 rounded-full bg-ink-300 sm:inline-block" />;

export function ClearanceFileHeader({ file, actions }: { file: ClearanceFileDetail; actions: ReactNode }) {
  const client = formatClientName(file.client_name);
  const priority = (file.priority || "").toLowerCase();
  return (
    <div className="border-b border-ink-200 pb-5">
      <Link href="/clearance" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 transition hover:text-ink-800">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to clearance
      </Link>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-2xl font-bold text-ink-900">
            <span className="whitespace-nowrap">File {file.file_ref}</span>
            {client && (
              <>
                <span aria-hidden className="font-normal text-ink-300">·</span>
                <span className="min-w-0 break-words text-brand-700">{client}</span>
              </>
            )}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <StatusPill file={file} />
            {(priority === "high" || priority === "urgent") && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${priority === "urgent" ? "bg-error-50 text-error-700" : "bg-warning-50 text-warning-700"}`}>
                {priority}
              </span>
            )}
            {file.sub_client && (
              <><Dot /><Meta label="Sub client: the client's own customer the goods are for">
                <span className="text-ink-400">Sub client</span> {formatClientName(file.sub_client)}
              </Meta></>
            )}
            {file.file_type_name && (<><Dot /><Meta icon={<IconFile />} label="Clearance type">{file.file_type_name}{file.clearance_sub_type_name ? ` · ${file.clearance_sub_type_name}` : ""}</Meta></>)}
            {file.latest_clearance_status && (
              <>
                <Dot />
                <Meta label="Clearance status">
                  <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700">{titleCase(file.latest_clearance_status)}</span>
                </Meta>
              </>
            )}
          </div>
        </div>
        <div className="shrink-0">{actions}</div>
      </div>
    </div>
  );
}
