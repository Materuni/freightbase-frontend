"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { downloadFile } from "@/lib/download";
import { Button } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DocumentUploadCard } from "@/components/DocumentUploadCard";
import { DocumentList } from "@/components/DocumentList";

interface Doc {
  id: string; file_url: string; original_filename: string; file_size_display: string;
  document_type: string; description: string; uploaded_by_email: string; created_at: string;
}

const DOC_TYPES = [
  { value: "other", label: "Other" }, { value: "invoice", label: "Invoice" },
  { value: "receipt", label: "Receipt" }, { value: "clearance_document", label: "Clearance document" },
  { value: "bond_document", label: "Bond document" }, { value: "trip_document", label: "Trip document" },
  { value: "fuel_receipt", label: "Fuel receipt" }, { value: "cash_receipt", label: "Cash receipt" },
];

/** Drop into any detail page to attach/list files against that record --
 * backed by the generic Document model (works for any resource type).
 * Same drag-and-drop attach as the create forms; Thosmamis-style list. */
export function DocumentsPanel({
  appLabel, modelName, objectId, canUpload = true,
  title = "Documents",
  subtitle = "Supporting documents attached to this record.",
}: {
  appLabel: string; modelName: string; objectId: string; canUpload?: boolean;
  title?: string; subtitle?: string;
}) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    return api.get("/api/v1/documents/", { params: { app_label: appLabel, model_name: modelName, object_id: objectId } })
      .then((r) => setDocs(apiList(r.data))).catch(() => setDocs([]))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (objectId) void load(); }, [appLabel, modelName, objectId]);

  function openUpload() { setFiles([]); setTypes([]); setErr(null); setOpen(true); }

  async function upload() {
    if (files.length === 0) { setErr("Add at least one file."); return; }
    setUploading(true); setErr(null);
    const failed: string[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const fd = new FormData();
      fd.append("app_label", appLabel); fd.append("model_name", modelName); fd.append("object_id", objectId);
      fd.append("document_type", types[i] || "other"); fd.append("file", files[i]);
      try { await api.post("/api/v1/documents/", fd); }
      catch (e: any) { failed.push(`${files[i].name}: ${e.response?.data?.detail ?? "upload failed"}`); }
    }
    setUploading(false);
    await load();
    if (failed.length) {
      // Keep only the files that did not go up, so a retry doesn't duplicate.
      const failedNames = new Set(failed.map((f) => f.split(":")[0]));
      const keep = files.map((f, i) => ({ f, t: types[i] })).filter(({ f }) => failedNames.has(f.name));
      setFiles(keep.map((k) => k.f)); setTypes(keep.map((k) => k.t));
      setErr(failed.join(" · "));
    } else {
      setOpen(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-ink-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </span>
          <div>
            <h2 className="text-base font-semibold text-ink-900">{title} ({docs.length})</h2>
            <p className="text-sm text-ink-500">{subtitle}</p>
          </div>
        </div>
        {canUpload && <Button variant="secondary" onClick={openUpload}>Upload documents</Button>}
      </div>
      <div className="p-6">
        <DocumentList
          loading={loading}
          documents={docs.map((d) => ({
            id: d.id,
            original_filename: d.original_filename,
            file_size_display: d.file_size_display,
            created_at: d.created_at,
            type_label: DOC_TYPES.find((t) => t.value === d.document_type)?.label ?? d.document_type,
            uploaded_by: d.uploaded_by_email,
            description: d.description,
          }))}
          emptyHint={canUpload ? "Use Upload documents to attach the first one." : undefined}
          onDownload={(d) => downloadFile(`/api/v1/documents/${d.id}/download/`, d.original_filename)}
        />
      </div>

      <Modal open={open} onClose={() => !uploading && setOpen(false)} title="Upload documents"
        subtitle="Drop files here, pick a type for each, then upload." size="lg">
        <div className="space-y-4">
          <DocumentUploadCard bare title={null} description={null} files={files} onChange={setFiles}
            typeOptions={DOC_TYPES} types={types} onTypesChange={setTypes} />
          {err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" disabled={uploading} onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" loading={uploading} loadingLabel="Uploading…" disabled={files.length === 0} onClick={() => void upload()}>
              Upload {files.length > 1 ? `${files.length} files` : "file"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
