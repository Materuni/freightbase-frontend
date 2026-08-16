"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Button, Badge } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import type {
  ClearanceFileDetail,
  ClearanceFileTransfer,
  ClearanceStatusCatalogItem,
} from "@/components/clearance/types";

function extractError(e: unknown, fallback: string) {
  const err = e as { response?: { data?: { detail?: string; error?: string } } };
  return err.response?.data?.detail || err.response?.data?.error || fallback;
}

export function useClearanceFileWorkflow(
  fileId: string,
  file: ClearanceFileDetail,
  onReload: () => void,
) {
  const perms = file.action_permissions;
  const [catalog, setCatalog] = useState<ClearanceStatusCatalogItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);
  const [transferUserId, setTransferUserId] = useState("");
  const [transferDeptId, setTransferDeptId] = useState("");

  const [respondOpen, setRespondOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [acceptConfirmOpen, setAcceptConfirmOpen] = useState(false);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [submitHodId, setSubmitHodId] = useState("");

  const [statusOpen, setStatusOpen] = useState(false);
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);
  const [statusForm, setStatusForm] = useState({ status_id: "", rejection_notes: "" });

  const [refsOpen, setRefsOpen] = useState(false);
  const [refsForm, setRefsForm] = useState({ pad: file.file_reference_pad ?? "", tansad: file.file_reference_tansad ?? "" });
  const [actionsOpen, setActionsOpen] = useState(false);

  useEffect(() => {
    setRefsForm({ pad: file.file_reference_pad ?? "", tansad: file.file_reference_tansad ?? "" });
  }, [file.file_reference_pad, file.file_reference_tansad]);

  useEffect(() => {
    const dept = file.status_department_type;
    fetchAllListItems<ClearanceStatusCatalogItem>(
      `/api/v1/clearance-status-catalog/?department_type=${encodeURIComponent(dept)}`,
    )
      .then(setCatalog)
      .catch(() => fetchAllListItems<ClearanceStatusCatalogItem>("/api/v1/clearance-status-catalog/").then(setCatalog));
  }, [file.status_department_type]);

  const selectedTransfer = useMemo(
    () => file.transfer_candidates.find((c) => c.user_id === transferUserId),
    [file.transfer_candidates, transferUserId],
  );
  const selectedStatus = useMemo(
    () => catalog.find((c) => c.id === statusForm.status_id),
    [catalog, statusForm.status_id],
  );
  const selectedHod = useMemo(
    () => file.submit_hod_candidates.find((c) => c.user_id === submitHodId),
    [file.submit_hod_candidates, submitHodId],
  );

  const hasPadAndTansad = Boolean((file.file_reference_pad || "").trim() && (file.file_reference_tansad || "").trim());

  const submitPrimary = perms.can_submit_to_hod && (hasPadAndTansad || !perms.can_update_status);
  const submitInMore = perms.can_submit_to_hod && !submitPrimary;
  const statusPrimary = perms.can_update_status && !perms.can_accept_reject && !submitPrimary && !perms.can_transfer;
  const statusInMore = perms.can_update_status && !statusPrimary;

  const transferBlurb = useMemo(() => {
    if (file.routing_policy.skip_operations && file.file_status !== "Opened") {
      return "This file type bypasses Operations. Send directly to Finance or Declaration staff.";
    }
    const last = file.transfers[0];
    if (last?.transfer_type === "Rejected") {
      return "Staff rejected this file. Choose who should receive it next.";
    }
    return "Select who should receive this file next.";
  }, [file]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setErr(null);
    try {
      await action();
      onReload();
    } catch (e) {
      setErr(extractError(e, "Action failed."));
    } finally {
      setBusy(false);
    }
  }

  function openSubmit() {
    setSubmitHodId(file.submit_hod_candidates.length === 1 ? file.submit_hod_candidates[0].user_id : "");
    setErr(null);
    setActionsOpen(false);
    setSubmitOpen(true);
  }

  function openTransfer() {
    setTransferUserId("");
    setTransferDeptId("");
    setErr(null);
    setActionsOpen(false);
    setTransferOpen(true);
  }

  function openStatus() {
    setStatusForm({ status_id: "", rejection_notes: "" });
    setErr(null);
    setActionsOpen(false);
    setStatusOpen(true);
  }

  function openRefs() {
    setRefsForm({ pad: file.file_reference_pad ?? "", tansad: file.file_reference_tansad ?? "" });
    setErr(null);
    setActionsOpen(false);
    setRefsOpen(true);
  }

  const hasPrimary = perms.can_accept_reject || submitPrimary || perms.can_transfer || statusPrimary;
  const hasMore = submitInMore || statusInMore;
  const showActionsMenu = hasPrimary || hasMore;
  const padPrimary = !showActionsMenu;

  return {
    busy,
    err,
    perms,
    hasPrimary,
    hasMore,
    showActionsMenu,
    padPrimary,
    submitPrimary,
    submitInMore,
    statusPrimary,
    statusInMore,
    transferBlurb,
    selectedTransfer,
    selectedStatus,
    selectedHod,
    transferOpen,
    setTransferOpen,
    transferConfirmOpen,
    setTransferConfirmOpen,
    transferUserId,
    setTransferUserId,
    transferDeptId,
    setTransferDeptId,
    respondOpen,
    setRespondOpen,
    rejectOpen,
    setRejectOpen,
    rejectReason,
    setRejectReason,
    acceptConfirmOpen,
    setAcceptConfirmOpen,
    submitOpen,
    setSubmitOpen,
    submitConfirmOpen,
    setSubmitConfirmOpen,
    submitHodId,
    setSubmitHodId,
    statusOpen,
    setStatusOpen,
    statusConfirmOpen,
    setStatusConfirmOpen,
    statusForm,
    setStatusForm,
    refsOpen,
    setRefsOpen,
    refsForm,
    setRefsForm,
    actionsOpen,
    setActionsOpen,
    catalog,
    run,
    openSubmit,
    openTransfer,
    openStatus,
    openRefs,
    fileId,
    file,
  };
}

export type ClearanceWorkflowState = ReturnType<typeof useClearanceFileWorkflow>;

export function ClearanceFileActionBar({ wf }: { wf: ClearanceWorkflowState }) {
  const { perms, busy, submitPrimary, submitInMore, statusPrimary, statusInMore, hasPrimary, showActionsMenu, padPrimary } = wf;

  return (
    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      {perms.can_accept_reject && (
        <Button disabled={busy} onClick={() => { wf.setErr(null); wf.setRespondOpen(true); }} className="shrink-0">
          <span className="hidden sm:inline">Respond to transfer</span>
          <span className="sm:hidden">Respond</span>
        </Button>
      )}
      {submitPrimary && (
        <Button disabled={busy} onClick={wf.openSubmit}>Submit to HOD</Button>
      )}
      {perms.can_transfer && (
        <Button disabled={busy} onClick={wf.openTransfer}>Transfer file</Button>
      )}
      {statusPrimary && (
        <Button disabled={busy} onClick={wf.openStatus}>Update status</Button>
      )}
      {padPrimary && (
        <Button disabled={busy} onClick={wf.openRefs}>Update PAD/TANSAD</Button>
      )}
      {showActionsMenu && (
        <div className="relative">
          <Button variant="ghost" disabled={busy} onClick={() => wf.setActionsOpen((v) => !v)} className="border border-ink-200">
            Actions ▾
          </Button>
          {wf.actionsOpen && (
            <>
              <button type="button" className="fixed inset-0 z-10" aria-label="Close menu" onClick={() => wf.setActionsOpen(false)} />
              <div className="absolute right-0 z-20 mt-1 min-w-[11rem] rounded-xl border border-ink-200 bg-white py-1 shadow-lg">
                {submitInMore && (
                  <button type="button" className="block w-full px-3 py-2 text-left text-sm text-ink-700 hover:bg-ink-50" onClick={wf.openSubmit}>
                    Submit to HOD
                  </button>
                )}
                {statusInMore && (
                  <button type="button" className="block w-full px-3 py-2 text-left text-sm text-ink-700 hover:bg-ink-50" onClick={wf.openStatus}>
                    Update status
                  </button>
                )}
                <button type="button" className="block w-full px-3 py-2 text-left text-sm text-ink-700 hover:bg-ink-50" onClick={wf.openRefs}>
                  Update PAD/TANSAD
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {!hasPrimary && !showActionsMenu && !padPrimary && (
        <span className="py-2 text-sm text-ink-400">No actions available</span>
      )}
    </div>
  );
}

export function ClearanceFileTransferTimeline({ transfers }: { transfers: ClearanceFileTransfer[] }) {
  if (transfers.length === 0) {
    return <p className="text-sm text-ink-500">No transfers yet.</p>;
  }
  return (
    <ul className="-mb-6">
      {transfers.map((t, i) => (
        <li key={t.id}>
          <div className="relative pb-6">
            {i < transfers.length - 1 && (
              <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-ink-200" />
            )}
            <div className="relative flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-4 ring-white">
                →
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-medium text-ink-900">
                  {t.from_user_email ?? "System"} → {t.to_user_email ?? "—"}
                </p>
                <p className="text-sm text-ink-500">{t.transfer_type}</p>
                {(t.from_department_name || t.to_department_name) && (
                  <p className="text-xs text-ink-400">
                    {t.from_department_name ?? "—"} → {t.to_department_name ?? "—"}
                  </p>
                )}
                {t.description && <p className="text-xs text-ink-500">{t.description}</p>}
                <time className="text-xs text-ink-400">{new Date(t.created_at).toLocaleString()}</time>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ClearanceFileWorkflowModals({ wf }: { wf: ClearanceWorkflowState }) {
  const { file, fileId, perms, busy, run, transferBlurb, selectedTransfer, selectedStatus, selectedHod, catalog } = wf;

  return (
    <>
      <Modal open={wf.transferOpen} onClose={() => wf.setTransferOpen(false)} title="Transfer file" subtitle={transferBlurb}>
        <form onSubmit={(e) => { e.preventDefault(); if (!wf.transferUserId) return; wf.setTransferConfirmOpen(true); }} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Recipient</span>
            <select required value={wf.transferUserId} onChange={(e) => {
              const id = e.target.value;
              wf.setTransferUserId(id);
              const c = file.transfer_candidates.find((x) => x.user_id === id);
              wf.setTransferDeptId(c?.department_id ?? "");
            }} className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm">
              <option value="">Select recipient…</option>
              {file.transfer_candidates.map((c) => (
                <option key={c.user_id} value={c.user_id}>
                  {c.display_name} {c.is_hod ? "(HOD)" : ""} — {c.department_name ?? "No dept"}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => wf.setTransferOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!wf.transferUserId}>Continue</Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={wf.transferConfirmOpen}
        onClose={() => wf.setTransferConfirmOpen(false)}
        onConfirm={() => run(async () => {
          await api.post(`/api/v1/clearance-files/${fileId}/transfer/`, {
            to_user_id: wf.transferUserId,
            ...(wf.transferDeptId ? { to_department_id: wf.transferDeptId } : {}),
          });
          wf.setTransferConfirmOpen(false);
          wf.setTransferOpen(false);
        })}
        title="Confirm file transfer"
        subtitle={`Send this file to ${selectedTransfer?.display_name ?? "recipient"}? They will receive it in their queue.`}
        confirmLabel="Confirm transfer"
        loading={busy}
      >
        {file.bl_number && <p className="mb-2 text-sm text-ink-600">BL: {file.bl_number}</p>}
      </ConfirmModal>

      <Modal open={wf.respondOpen} onClose={() => wf.setRespondOpen(false)} title="Respond to transfer"
        subtitle="Accept to take ownership of this file, or reject with a reason.">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => wf.setAcceptConfirmOpen(true)} disabled={busy}>Accept</Button>
          <Button variant="danger" onClick={() => { wf.setRejectReason(""); wf.setRejectOpen(true); }} disabled={busy}>Reject</Button>
        </div>
      </Modal>
      <ConfirmModal
        open={wf.acceptConfirmOpen}
        onClose={() => wf.setAcceptConfirmOpen(false)}
        onConfirm={() => run(async () => {
          if (!perms.pending_transfer_id) throw new Error("No pending transfer.");
          await api.post(`/api/v1/clearance-transfers/${perms.pending_transfer_id}/accept/`);
          wf.setAcceptConfirmOpen(false);
          wf.setRespondOpen(false);
        })}
        title="Accept transfer"
        subtitle="You will become the current holder of this file."
        confirmLabel="Accept"
        loading={busy}
      />
      <Modal open={wf.rejectOpen} onClose={() => wf.setRejectOpen(false)} title="Reject transfer">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!wf.rejectReason.trim() || !perms.pending_transfer_id) return;
          run(async () => {
            await api.post(`/api/v1/clearance-transfers/${perms.pending_transfer_id}/reject/`, {
              rejection_reason: wf.rejectReason.trim(),
            });
            wf.setRejectOpen(false);
            wf.setRespondOpen(false);
          });
        }} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Rejection reason</span>
            <textarea required value={wf.rejectReason} onChange={(e) => wf.setRejectReason(e.target.value)} rows={3}
              className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm" placeholder="Why are you rejecting this transfer?" />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setRejectOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={busy}>Reject transfer</Button>
          </div>
        </form>
      </Modal>

      <Modal open={wf.submitOpen} onClose={() => wf.setSubmitOpen(false)} title="Submit to HOD"
        subtitle="Send this file back to your department head for review.">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (file.submit_hod_candidates.length > 1 && !wf.submitHodId) return;
          wf.setSubmitConfirmOpen(true);
        }} className="space-y-4">
          {file.submit_hod_candidates.length > 1 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink-600">Head of department</span>
              <select required value={wf.submitHodId} onChange={(e) => wf.setSubmitHodId(e.target.value)}
                className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm">
                <option value="">Select HOD…</option>
                {file.submit_hod_candidates.map((h) => (
                  <option key={h.user_id} value={h.user_id}>{h.display_name}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setSubmitOpen(false)}>Cancel</Button>
            <Button type="submit">Continue</Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={wf.submitConfirmOpen}
        onClose={() => wf.setSubmitConfirmOpen(false)}
        onConfirm={() => run(async () => {
          const hodId = wf.submitHodId || file.submit_hod_candidates[0]?.user_id;
          await api.post(`/api/v1/clearance-files/${fileId}/submit/`, hodId ? { to_user_id: hodId } : {});
          wf.setSubmitConfirmOpen(false);
          wf.setSubmitOpen(false);
        })}
        title="Confirm submit to HOD"
        subtitle={`Submit this file to ${selectedHod?.display_name ?? file.submit_hod_candidates[0]?.display_name ?? "HOD"}?`}
        confirmLabel="Submit to HOD"
        loading={busy}
      />

      <Modal open={wf.statusOpen} onClose={() => wf.setStatusOpen(false)} title="Update clearance status"
        subtitle={`Showing ${file.status_department_type} status options for your current workflow lane.`}>
        <form onSubmit={(e) => { e.preventDefault(); if (!wf.statusForm.status_id) return; wf.setStatusConfirmOpen(true); }} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Status</span>
            <select required value={wf.statusForm.status_id} onChange={(e) => wf.setStatusForm((p) => ({ ...p, status_id: e.target.value }))}
              className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm">
              <option value="">{catalog.length ? "Select status…" : "Loading…"}</option>
              {catalog.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Rejection notes (optional)</span>
            <textarea value={wf.statusForm.rejection_notes}
              onChange={(e) => wf.setStatusForm((p) => ({ ...p, rejection_notes: e.target.value }))}
              rows={3} placeholder="Notes if status is rejection…"
              className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm" />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setStatusOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!wf.statusForm.status_id}>Continue</Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={wf.statusConfirmOpen}
        onClose={() => wf.setStatusConfirmOpen(false)}
        onConfirm={() => run(async () => {
          await api.post(`/api/v1/clearance-files/${fileId}/status/`, {
            status_id: wf.statusForm.status_id,
            rejection_notes: wf.statusForm.rejection_notes || undefined,
          });
          wf.setStatusConfirmOpen(false);
          wf.setStatusOpen(false);
        })}
        title="Confirm clearance status"
        subtitle={`Save status as "${selectedStatus?.name ?? "selected"}"? Current: ${file.latest_clearance_status ?? "—"}`}
        confirmLabel="Update status"
        loading={busy}
      />

      <Modal open={wf.refsOpen} onClose={() => wf.setRefsOpen(false)} title="Update PAD / TANSAD"
        subtitle="Declaration reference numbers for this file.">
        <form onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api.patch(`/api/v1/clearance-files/${fileId}/declaration-references/`, {
              file_reference_pad: wf.refsForm.pad,
              file_reference_tansad: wf.refsForm.tansad,
            });
            wf.setRefsOpen(false);
          });
        }} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">PAD</span>
            <input value={wf.refsForm.pad} onChange={(e) => wf.setRefsForm((p) => ({ ...p, pad: e.target.value }))}
              className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">TANSAD</span>
            <input value={wf.refsForm.tansad} onChange={(e) => wf.setRefsForm((p) => ({ ...p, tansad: e.target.value }))}
              className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm" />
          </label>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setRefsOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Save references</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
      <div className="border-b border-ink-200 px-6 py-4">
        <div className="flex items-center gap-3">
          {icon && <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>}
          <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

export function ClearanceFileDetailSections({ file }: { file: ClearanceFileDetail }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_minmax(0,280px)]">
      <div className="min-w-0 space-y-6">
        <Section title="File information" icon={<span className="text-lg">📄</span>}>
          <dl className="divide-y divide-ink-100">
            <div className="grid grid-cols-1 gap-4 py-3 sm:grid-cols-2">
              <div><dt className="text-sm text-ink-500">BL</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.bl_number || "—"}</dd></div>
              <div><dt className="text-sm text-ink-500">Client</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.client_name}</dd></div>
              <div><dt className="text-sm text-ink-500">Type</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.file_type_name ?? "—"}</dd></div>
              <div><dt className="text-sm text-ink-500">Sub type</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.clearance_sub_type_name ?? "—"}</dd></div>
              <div><dt className="text-sm text-ink-500">PAD</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.file_reference_pad || "—"}</dd></div>
              <div><dt className="text-sm text-ink-500">TANSAD</dt><dd className="mt-1 text-sm font-medium text-ink-900">{file.file_reference_tansad || "—"}</dd></div>
            </div>
          </dl>
        </Section>

        <Section title="Transfer history">
          <ClearanceFileTransferTimeline transfers={file.transfers} />
        </Section>

        <Section title="Clearance status history">
          <div className="space-y-3">
            {file.operational_status_events.length === 0 && <p className="text-sm text-ink-500">No clearance status recorded yet.</p>}
            {file.operational_status_events.map((e) => (
              <div key={e.id} className="border-l-2 border-emerald-200 pl-3">
                <div className="text-sm font-medium text-ink-800">{e.status_name}</div>
                {e.rejection_notes && <div className="text-xs text-ink-500">{e.rejection_notes}</div>}
                <div className="text-[11px] text-ink-400">{e.changed_by_email ?? "system"} · {new Date(e.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="space-y-6">
        <Section title="Details">
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-ink-500">Workflow status</p>
              <div className="mt-1"><Badge value={file.file_status} /></div>
            </div>
            <div>
              <p className="text-ink-500">Clearance status</p>
              <p className="mt-1 font-medium text-ink-900">{file.latest_clearance_status ?? "—"}</p>
            </div>
            <div>
              <p className="text-ink-500">Assigned to</p>
              <p className="mt-1 font-medium text-ink-900">{file.assigned_to_email ?? "No one yet"}</p>
            </div>
            <div>
              <p className="text-ink-500">Priority</p>
              <p className="mt-1 font-medium capitalize text-ink-900">{file.priority ?? "—"}</p>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}
