"use client";
import { useState } from "react";
import { Button } from "@/components/primitives";
import { FileTypeIcon } from "@/components/DocumentUploadCard";

export interface DocumentListItem {
  id: string;
  original_filename: string;
  file_size_display?: string;
  created_at?: string;
  /** Shown as a small tag; "other" is left out. */
  type_label?: string | null;
  uploaded_by?: string | null;
  description?: string | null;
}

/**
 * Saved attachments, one row each -- Thosmamis DocumentList pattern: file-type
 * tile, name, size · date · type · who uploaded, and a Download button.
 * Shared by DocumentsPanel and the creation-intake documents card.
 */
export function DocumentList({
  documents,
  loading = false,
  onDownload,
  emptyTitle = "No documents attached yet",
  emptyHint,
}: {
  documents: DocumentListItem[];
  loading?: boolean;
  onDownload: (doc: DocumentListItem) => Promise<void> | void;
  emptyTitle?: string;
  emptyHint?: string;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (loading) return <p className="py-6 text-center text-sm text-ink-400">Loading documents…</p>;

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-8 text-center">
        <svg className="mx-auto mb-3 h-11 w-11 text-ink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-sm font-medium text-ink-800">{emptyTitle}</p>
        {emptyHint && <p className="mt-1 text-xs text-ink-500">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((d) => {
        const meta = [
          d.file_size_display,
          d.created_at ? new Date(d.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : null,
          d.uploaded_by,
        ].filter(Boolean);
        return (
          <div key={d.id} className="flex items-center justify-between gap-4 rounded-xl border border-ink-200 bg-white p-3 transition hover:border-ink-300 sm:p-4">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              <FileTypeIcon name={d.original_filename} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-900" title={d.original_filename}>{d.original_filename}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
                  {meta.map((m, i) => (
                    <span key={i} className="inline-flex items-center gap-2">
                      {i > 0 && <span aria-hidden className="text-ink-300">•</span>}
                      <span className="truncate">{m}</span>
                    </span>
                  ))}
                  {d.type_label && d.type_label.toLowerCase() !== "other" && (
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 font-medium text-ink-600">{d.type_label}</span>
                  )}
                </div>
                {d.description && <p className="mt-1 text-xs text-ink-600">{d.description}</p>}
              </div>
            </div>
            <Button
              variant="secondary"
              className="shrink-0 !min-h-8 !px-3 !py-1.5"
              loading={busyId === d.id}
              loadingLabel="Opening…"
              onClick={async () => {
                setBusyId(d.id); setError(null);
                try { await onDownload(d); } catch { setError(`Couldn't download ${d.original_filename}.`); }
                finally { setBusyId(null); }
              }}
            >
              Download
            </Button>
          </div>
        );
      })}
      {error && <p className="text-sm text-error-600">{error}</p>}
    </div>
  );
}
