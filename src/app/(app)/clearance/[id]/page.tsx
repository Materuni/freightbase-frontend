"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { PageLoader } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import {
  useClearanceFileWorkflow,
  ClearanceFileActionBar,
  ClearanceFileWorkflowModals,
} from "@/components/clearance/ClearanceFileWorkflow";
import { ClearanceFileDetailSections } from "@/components/clearance/ClearanceDetailsSections";
import { ClearanceFileHeader } from "@/components/clearance/ClearanceFileHeader";
import { ClearanceInvoicesCard } from "@/components/clearance/ClearanceInvoicesCard";
import { ClearanceExpensesSection } from "@/components/clearance/ClearanceExpenses";
import { clearanceMoneySummary, useClearanceFileMoney } from "@/components/clearance/clearanceMoney";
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
  const money = useClearanceFileMoney(file.id);
  const moneySummary = useMemo(() => clearanceMoneySummary(file, money.cash, money.fuel), [file, money.cash, money.fuel]);

  return (
    <div className="space-y-6">
      <ClearanceFileHeader file={file} actions={<ClearanceFileActionBar wf={wf} />} />

      {wf.err && (
        <p className="rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">{wf.err}</p>
      )}

      <ClearanceFileDetailSections
        file={file}
        moneySummary={moneySummary}
        moneyLoading={money.loading}
        onEditFinancials={file.action_permissions.can_edit_financials ? wf.openFinancials : undefined}
        expenses={<ClearanceExpensesSection fileId={file.id} cash={money.cash} fuel={money.fuel} loading={money.loading} />}
        invoices={<ClearanceInvoicesCard fileId={file.id} refreshKey={file.updated_at}
          agreed={{ amount: [file.quotation_agreed, file.agency_fee, file.debt_note].reduce((s, v) => s + (parseFloat(v || "0") || 0), 0), currency: file.currency }}
          client={{ id: file.client, name: file.client_name }} />}
      />

      <DocumentsPanel
        appLabel="clearance"
        modelName="clearancefile"
        objectId={file.id}
        canUpload={file.action_permissions.can_upload_documents}
        subtitle="Supporting documents attached while processing this file."
      />

      <ClearanceFileWorkflowModals wf={wf} />
    </div>
  );
}
