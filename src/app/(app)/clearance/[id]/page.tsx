"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Badge, PageLoader } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import {
  useClearanceFileWorkflow,
  ClearanceFileActionBar,
  ClearanceFileWorkflowModals,
} from "@/components/clearance/ClearanceFileWorkflow";
import { ClearanceFileDetailSections } from "@/components/clearance/ClearanceDetailsSections";
import { ClearanceExpensesSection } from "@/components/clearance/ClearanceExpenses";
import { ClearanceWorkflowOverview } from "@/components/clearance/ClearanceWorkflowOverview";
import type { ClearanceFileDetail } from "@/components/clearance/types";
import { formatClientName } from "@/lib/textFormatting";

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

  if (loading) return <PageLoader />;

  if (!file) {
    return (
      <div>
        <Link href="/clearance" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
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
      <Link href="/clearance" className="inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">
        ← Clearance files
      </Link>

      <div className="flex flex-col gap-4 border-b border-ink-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-ink-900">{file.file_number}</h1>
            <Badge value={file.file_status} />
          </div>
          {file.client_name && (
            <p className="mt-1 text-sm text-ink-500">{formatClientName(file.client_name)}</p>
          )}
        </div>
        <ClearanceFileActionBar wf={wf} />
      </div>

      {wf.err && (
        <p className="rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">{wf.err}</p>
      )}

      <ClearanceWorkflowOverview file={file} />

      <ClearanceFileDetailSections
        file={file}
        onTransfer={file.action_permissions.can_transfer ? wf.openTransfer : undefined}
        onUpdateStatus={file.action_permissions.can_update_status ? wf.openStatus : undefined}
      />

      <ClearanceExpensesSection fileId={file.id} />

      <DocumentsPanel
        appLabel="clearance"
        modelName="clearancefile"
        objectId={file.id}
        canUpload={file.action_permissions.can_upload_documents}
      />

      <ClearanceFileWorkflowModals wf={wf} />
    </div>
  );
}
