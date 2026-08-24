"use client";
import { useCallback, useRef, useState } from "react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png"];

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (["jpg", "jpeg", "png"].includes(ext ?? "")) return "🖼️";
  if (ext === "pdf") return "📄";
  if (["doc", "docx"].includes(ext ?? "")) return "📝";
  if (["xls", "xlsx"].includes(ext ?? "")) return "📊";
  return "📎";
}

/** Drag-and-drop attachment picker for create forms — Thosmamis DocumentUpload pattern. */
export function DocumentUploadCard({
  files,
  onChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const validate = useCallback((file: File): string | null => {
    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_EXTENSIONS.includes(ext)) return `File type ${ext} is not allowed.`;
    if (file.size > MAX_FILE_SIZE) return `File exceeds ${MAX_FILE_SIZE / (1024 * 1024)} MB limit.`;
    return null;
  }, []);

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming?.length) return;
    const next = [...files];
    const nextErrors: string[] = [];
    Array.from(incoming).forEach((file) => {
      const err = validate(file);
      if (err) nextErrors.push(`${file.name}: ${err}`);
      else next.push(file);
    });
    setErrors(nextErrors);
    onChange(next);
  }, [files, onChange, validate]);

  function removeAt(index: number) {
    setErrors([]);
    onChange(files.filter((_, i) => i !== index));
  }

  return (
    <div className="border-t border-ink-100 pt-6">
      <span className="mb-1 block text-sm font-medium text-ink-700">Attach documents (optional)</span>
      <p className="mb-4 text-sm text-ink-500">
        You can attach invoices, receipts, or supporting documents.
      </p>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        className={`mb-4 rounded-xl border-2 border-dashed p-6 text-center transition ${
          dragging ? "border-brand-400 bg-brand-50" : "border-ink-200 bg-ink-50/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="hidden"
          id="cash-request-doc-upload"
          onChange={(e) => { addFiles(e.target.files); if (inputRef.current) inputRef.current.value = ""; }}
        />
        <label htmlFor="cash-request-doc-upload" className="flex cursor-pointer flex-col items-center">
          <svg className="mb-3 h-10 w-10 text-ink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-ink-600">
            <span className="font-semibold text-brand-600">Click to upload</span> or drag and drop
          </p>
          <p className="mt-1 text-xs text-ink-400">
            PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (max {MAX_FILE_SIZE / (1024 * 1024)} MB)
          </p>
        </label>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, i) => (
            <div key={`${file.name}-${i}`} className="flex items-start justify-between gap-3 rounded-xl border border-ink-100 bg-white p-3">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="text-xl">{fileIcon(file.name)}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{file.name}</p>
                  <p className="text-xs text-ink-400">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="shrink-0 text-ink-400 hover:text-error-600"
                aria-label={`Remove ${file.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-3 space-y-1 rounded-lg bg-error-50 px-3 py-2">
          {errors.map((err, i) => (
            <p key={i} className="text-xs text-error-700">{err}</p>
          ))}
        </div>
      )}
    </div>
  );
}
