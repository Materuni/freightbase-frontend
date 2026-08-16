"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import {
  useClearanceFileWorkflow,
  ClearanceFileActionBar,
  ClearanceFileWorkflowModals,
  ClearanceFileDetailSections,
} from "@/components/clearance/ClearanceFileWorkflow";
import type { ClearanceFileDetail } from "@/components/clearance/types";

export default function ClearanceFileDetail() {
  const { id } = useParams<{ id: string }>();
  const [file, setFile] = useState<ClearanceFileDetail | null>(null);

  const load = () => {
    api.get(`/api/v1/clearance-files/${id}/`).then((r) => setFile(r.data)).catch(() => {});
  };

  useEffect(() => {
    if (!id) return;
    load();
  }, [id]);

  if (!file) return <div className="text-sm text-ink-400">Loading…</div>;

  return <ClearanceFileDetailContent id={id} file={file} onReload={load} />;
}

function ClearanceFileDetailContent({
  id,
  file,
  onReload,
}: {
  id: string;
  file: ClearanceFileDetail;
  onReload: () => void;
}) {
  const wf = useClearanceFileWorkflow(id, file, onReload);

  return (
    <div className="space-y-6">
      <Link href="/clearance" className="inline-block text-sm font-semibold text-brand-600 hover:underline">
        ← Clearance files
      </Link>

      <div className="flex flex-col gap-4 border-b border-ink-200 pb-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Clearance file</p>
          <h1 className="mt-1 text-2xl font-bold text-ink-900">{file.file_number}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {file.client_name}
            {file.bl_number ? ` · BL ${file.bl_number}` : ""}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge value={file.file_status} />
            {file.latest_clearance_status && (
              <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                {file.latest_clearance_status}
              </span>
            )}
          </div>
        </div>
        <ClearanceFileActionBar wf={wf} />
      </div>

      {wf.err && (
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{wf.err}</p>
      )}

      <ClearanceFileDetailSections file={file} />

      <DocumentsPanel appLabel="operations" modelName="clearancefile" objectId={file.id} />

      <ClearanceFileWorkflowModals wf={wf} />
    </div>
  );
}
