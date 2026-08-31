"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { downloadFile } from "@/lib/download";
import { Button, Card } from "@/components/primitives";
import { IconFile } from "@/components/icons";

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

/** Drop into any detail page to attach/list files against that record —
 * backed by the generic Document model (works for any resource type). */
export function DocumentsPanel({
  appLabel, modelName, objectId, canUpload = true,
}: {
  appLabel: string; modelName: string; objectId: string; canUpload?: boolean;
}) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docType, setDocType] = useState("other");
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = () => {
    api.get("/api/v1/documents/", { params: { app_label: appLabel, model_name: modelName, object_id: objectId } })
      .then((r) => setDocs(r.data.results ?? r.data)).catch(() => {});
  };
  useEffect(() => { if (objectId) load(); }, [appLabel, modelName, objectId]);

  async function upload(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const file = fileInput.current?.files?.[0];
    if (!file) { setErr("Choose a file first."); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("app_label", appLabel); fd.append("model_name", modelName); fd.append("object_id", objectId);
      fd.append("document_type", docType); fd.append("file", file);
      await api.post("/api/v1/documents/", fd);
      if (fileInput.current) fileInput.current.value = "";
      load();
    } catch (e: any) {
      setErr(e.response?.data?.detail ?? "Upload failed.");
    } finally { setUploading(false); }
  }

  async function download(d: Doc) {
    setDownloadingId(d.id); setErr(null);
    try { await downloadFile(`/api/v1/documents/${d.id}/download/`, d.original_filename); }
    catch { setErr("Couldn't download that file."); }
    finally { setDownloadingId(null); }
  }

  return (
    <Card className="p-5">
      <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900">
        <IconFile className="h-4 w-4 text-brand-500" /> Documents
      </h2>
      <div className="space-y-2">
        {docs.length === 0 && <p className="text-sm text-ink-400">No documents attached yet.</p>}
        {docs.map((d) => (
          <button key={d.id} onClick={() => download(d)} disabled={downloadingId === d.id}
            className="flex w-full items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-left text-sm hover:bg-ink-50 disabled:opacity-60">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-brand-600">{d.original_filename}</span>
              <span className="block text-xs text-ink-400">
                {DOC_TYPES.find((t) => t.value === d.document_type)?.label ?? d.document_type} · {d.file_size_display} · {d.uploaded_by_email}
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-brand-600">{downloadingId === d.id ? "…" : "Download"}</span>
          </button>
        ))}
      </div>
      {canUpload && (
      <form onSubmit={upload} className="mt-4 flex flex-wrap items-end gap-2">
        <select value={docType} onChange={(e) => setDocType(e.target.value)}
          className="rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 shadow-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
          {DOC_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <input ref={fileInput} type="file"
          className="flex-1 min-w-[10rem] rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-600 file:mr-2 file:rounded-md file:border-0 file:bg-brand-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-brand-700" />
        <Button type="submit" loading={uploading} loadingLabel="Uploading…">Upload</Button>
      </form>
      )}
      {err && <p className="mt-2 text-sm text-error-600">{err}</p>}
    </Card>
  );
}
