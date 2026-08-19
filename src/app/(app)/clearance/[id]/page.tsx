"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, Spinner } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import {
  useClearanceFileWorkflow,
  ClearanceFileActionBar,
  ClearanceFileWorkflowModals,
} from "@/components/clearance/ClearanceFileWorkflow";
import { ClearanceFileDetailSections } from "@/components/clearance/ClearanceDetailsSections";
import { ClearanceExpensesSection } from "@/components/clearance/ClearanceExpenses";
import type { ClearanceFileDetail } from "@/components/clearance/types";

export default function ClearanceFileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [file, setFile] = useState<ClearanceFileDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!id) return;
    setError(null);
    return api.get(`/api/v1/clearance-files/${id}/`)
      .then((r) => setFile(r.data))
      .catch((e: { response?: { status?: number; data?: { detail?: string } } }) => {
        setFile(null);
        setError(e.response?.status === 404
          ? "This clearance file could not be found."
          : (e.response?.data?.detail || "Failed to load this clearance file."));
      });
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    load()?.finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner className="h-8 w-8 text-brand-500" />
      </div>
    );
  }

  if (!file) {
    return (
      <div>
        <Link href="/clearance" className="text-sm font-semibold text-brand-600 hover:underline">
          ← Clearance files
        </Link>
        <p className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
          {error || "This clearance file could not be found."}
        </p>
      </div>
    );
  }

  return <ClearanceFileDetailContent id={id} file={file} onReload={() => { void load(); }} />;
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

      <ClearanceFileDetailSections
        file={file}
        onTransfer={file.action_permissions.can_transfer ? wf.openTransfer : undefined}
        onUpdateStatus={file.action_permissions.can_update_status ? wf.openStatus : undefined}
      />

      <ClearanceExpensesSection fileId={file.id} />

      <DocumentsPanel appLabel="clearance" modelName="clearancefile" objectId={file.id} />

      <ClearanceFileWorkflowModals wf={wf} />
    </div>
  );
}
