"use client";
import { useCallback, useId, useRef, useState } from "react";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png"];

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const KIND: Record<string, { label: string; cls: string }> = {
  pdf: { label: "PDF", cls: "bg-error-50 text-error-600" },
  doc: { label: "DOC", cls: "bg-brand-50 text-brand-700" },
  xls: { label: "XLS", cls: "bg-success-50 text-success-700" },
  img: { label: "IMG", cls: "bg-accent-50 text-accent-600" },
  other: { label: "FILE", cls: "bg-ink-100 text-ink-600" },
};

function kindOf(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return KIND.pdf;
  if (ext === "doc" || ext === "docx") return KIND.doc;
  if (ext === "xls" || ext === "xlsx" || ext === "csv") return KIND.xls;
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return KIND.img;
  return KIND.other;
}

/** Square file-type tile used by every attachment list (upload queue and saved documents). */
export function FileTypeIcon({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const k = kindOf(name);
  const box = size === "sm" ? "h-9 w-9 text-[9px]" : "h-11 w-11 text-[10px]";
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-lg font-bold tracking-wide ${box} ${k.cls}`} aria-hidden>
      <svg className="absolute inset-0 m-auto h-[70%] w-[70%] opacity-25" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6" />
      </svg>
      <span className="relative">{k.label}</span>
    </span>
  );
}

export interface DocTypeOption { value: string; label: string }

/**
 * Drag-and-drop attachment picker -- Thosmamis DocumentUpload pattern. Used by
 * create forms (cash request, clearance file) and by the Upload documents
 * dialog on every detail page, so attaching looks the same everywhere.
 * With `typeOptions`, each queued file gets its own document type.
 */
export function DocumentUploadCard({
  files,
  onChange,
  title = "Attach documents (optional)",
  description = "You can attach invoices, receipts, or supporting documents.",
  bare = false,
  typeOptions,
  types,
  onTypesChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  title?: string | null;
  description?: string | null;
  /** No top divider / heading spacing (inside a dialog). */
  bare?: boolean;
  typeOptions?: DocTypeOption[];
  types?: string[];
  onTypesChange?: (types: string[]) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const defaultType = typeOptions?.[0]?.value ?? "";

  const validate = useCallback((file: File): string | null => {
    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_EXTENSIONS.includes(ext)) return `File type ${ext} is not allowed.`;
    if (file.size > MAX_FILE_SIZE) return `File exceeds ${MAX_FILE_SIZE / (1024 * 1024)} MB limit.`;
    return null;
  }, []);

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming?.length) return;
    const next = [...files];
    const nextTypes = [...(types ?? files.map(() => defaultType))];
    const nextErrors: string[] = [];
    Array.from(incoming).forEach((file) => {
      const err = validate(file);
      if (err) nextErrors.push(`${file.name}: ${err}`);
      else { next.push(file); nextTypes.push(defaultType); }
    });
    setErrors(nextErrors);
    onChange(next);
    onTypesChange?.(nextTypes);
  }, [files, types, defaultType, onChange, onTypesChange, validate]);

  function removeAt(index: number) {
    setErrors([]);
    onChange(files.filter((_, i) => i !== index));
    onTypesChange?.((types ?? []).filter((_, i) => i !== index));
  }

  return (
    <div className={bare ? "" : "border-t border-ink-100 pt-6"}>
      {title && <span className="mb-1 block text-sm font-medium text-ink-700">{title}</span>}
      {description && <p className="mb-4 text-sm text-ink-500">{description}</p>}

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        className={`mb-4 rounded-xl border-2 border-dashed p-6 text-center transition ${
          dragging ? "border-brand-400 bg-brand-50" : "border-ink-200 bg-ink-50/60 hover:border-brand-300"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="hidden"
          id={inputId}
          onChange={(e) => { addFiles(e.target.files); if (inputRef.current) inputRef.current.value = ""; }}
        />
        <label htmlFor={inputId} className="flex cursor-pointer flex-col items-center">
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
            <div key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white p-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <FileTypeIcon name={file.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{file.name}</p>
                  <p className="text-xs text-ink-400">{formatFileSize(file.size)}</p>
                </div>
              </div>
              {typeOptions && (
                <select
                  aria-label={`Document type for ${file.name}`}
                  value={types?.[i] ?? defaultType}
                  onChange={(e) => {
                    const next = [...(types ?? files.map(() => defaultType))];
                    next[i] = e.target.value;
                    onTypesChange?.(next);
                  }}
                  className="shrink-0 rounded-lg border border-ink-200 bg-white px-2 py-1 text-xs font-medium text-ink-700 outline-none focus:border-brand-500"
                >
                  {typeOptions.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              )}
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-400 hover:bg-error-50 hover:text-error-600"
                aria-label={`Remove ${file.name}`}
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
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
