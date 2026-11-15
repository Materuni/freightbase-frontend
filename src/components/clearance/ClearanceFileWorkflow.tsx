"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { downloadFile } from "@/lib/download";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Button, Select, Field, TextArea } from "@/components/primitives";
import { AmountInput } from "@/components/finance/AmountInput";
import { maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import { DatePicker } from "@/components/form/DatePicker";
import { ClearanceTypePicker } from "./ClearanceTypePicker";
import { DetailActions } from "@/components/DetailActions";
import type { DetailActionItem } from "@/lib/detailActions";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { formatClientName, toClientSelectOption } from "@/lib/textFormatting";
import type {
  ClearanceFileDetail,
  ClearanceStatusCatalogItem,
  TransferRouteMode,
} from "@/components/clearance/types";
import {
  filterCandidatesByRoute,
  lastTransferFromOperations,
  submitToHodBlurb,
  transferModalBlurb,
} from "./transferRoute";
import { titleCase } from "./format";

function extractError(e: unknown, fallback: string) {
  const err = e as { response?: { data?: { detail?: string; error?: string } } };
  return err.response?.data?.detail || err.response?.data?.error || fallback;
}

type EditForm = {
  client: string;
  description: string;
  bl_number: string;
  other_reference: string;
  sub_client: string;
  client_invoice_number: string;
  container_or_chasis: string;
  file_type: string;
  clearance_sub_type: string;
  opened_date: string;
  vessel_arrived_on: string;
  priority: string;
  quotation_agreed: string;
  agency_fee: string;
  debt_note: string;
  dollar_rate: string;
  currency: string;
};

function editFormFromFile(file: ClearanceFileDetail): EditForm {
  return {
    client: file.client || "",
    description: file.description || "",
    bl_number: file.bl_number || "",
    other_reference: file.other_reference || "",
    sub_client: file.sub_client || "",
    client_invoice_number: file.client_invoice_number || "",
    container_or_chasis: file.container_or_chasis || "",
    file_type: file.file_type || "",
    clearance_sub_type: file.clearance_sub_type || "",
    opened_date: file.opened_date ? file.opened_date.slice(0, 10) : "",
    vessel_arrived_on: file.vessel_arrived_on ? file.vessel_arrived_on.slice(0, 10) : "",
    priority: file.priority || "standard",
    quotation_agreed: maskAmountInput(file.quotation_agreed || "", file.currency || "TZS"),
    agency_fee: maskAmountInput(file.agency_fee || "", file.currency || "TZS"),
    debt_note: maskAmountInput(file.debt_note || "", file.currency || "TZS"),
    dollar_rate: maskAmountInput(file.dollar_rate ?? "", ""),
    currency: file.currency || "TZS",
  };
}

type FinancialsForm = {
  currency: string;
  quotation_agreed: string;
  agency_fee: string;
  debt_note: string;
  dollar_rate: string;
};

function financialsFormFromFile(file: ClearanceFileDetail): FinancialsForm {
  const currency = file.currency || "USD";
  const blankZero = (v: string | null | undefined) => (v && parseFloat(v) !== 0 ? maskAmountInput(v, currency) : "");
  return {
    currency,
    quotation_agreed: blankZero(file.quotation_agreed),
    agency_fee: blankZero(file.agency_fee),
    debt_note: blankZero(file.debt_note),
    dollar_rate: blankZero(file.dollar_rate),
  };
}

/** Debt note is billed on top of the agreed quote or agency fee, never alone (Thosmamis rule). */
export function debtNoteError(f: { quotation_agreed: string; agency_fee: string; debt_note: string }) {
  const n = (v: string) => parseFloat(parseAmountFromDisplay(v) || "0") || 0;
  return n(f.debt_note) > 0 && n(f.quotation_agreed) <= 0 && n(f.agency_fee) <= 0
    ? "A debt note is added on top of the agreed quote or the agency fee. Enter one of them first."
    : undefined;
}

function financialsRecorded(file: ClearanceFileDetail) {
  return [file.quotation_agreed, file.agency_fee, file.debt_note].some((v) => parseFloat(v || "0") > 0);
}

export function useClearanceFileWorkflow(
  fileId: string,
  file: ClearanceFileDetail,
  onReload: () => void,
) {
  const perms = file.action_permissions;
  const { email: myEmail } = useAuth();
  const [catalog, setCatalog] = useState<ClearanceStatusCatalogItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);
  const [transferUserId, setTransferUserId] = useState("");
  const [transferDeptId, setTransferDeptId] = useState("");
  const [routeMode, setRouteMode] = useState<TransferRouteMode>("");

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

  const [editOpen, setEditOpen] = useState(false);
  const [financialsOpen, setFinancialsOpen] = useState(false);
  const [financialsForm, setFinancialsForm] = useState(() => financialsFormFromFile(file));
  const [editForm, setEditForm] = useState<EditForm>(() => editFormFromFile(file));
  const [pdfBusy, setPdfBusy] = useState<"clearance" | "financial" | null>(null);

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

  const declarationHoldSplit = Boolean(
    perms.can_transfer
      && file.status_department_type === "Declaration"
      && file.transfers.length > 0,
  );
  const operationsHoldSplit = Boolean(
    perms.can_transfer
      && file.status_department_type === "Operation"
      && lastTransferFromOperations(file),
  );
  const transferRouteSplit = declarationHoldSplit || operationsHoldSplit;

  const routedCandidates = useMemo(
    () => {
      const source = transferRouteSplit ? filterCandidatesByRoute(file.transfer_candidates, routeMode) : file.transfer_candidates;
      return source.filter((c) => !myEmail || c.email !== myEmail);
    },
    [file.transfer_candidates, transferRouteSplit, routeMode, myEmail],
  );

  const selectedTransfer = useMemo(
    () => routedCandidates.find((c) => c.user_id === transferUserId),
    [routedCandidates, transferUserId],
  );
  const selectedStatus = useMemo(
    () => catalog.find((c) => c.id === statusForm.status_id),
    [catalog, statusForm.status_id],
  );
  const submitHodCandidates = useMemo(
    () => file.submit_hod_candidates.filter((c) => !myEmail || c.email !== myEmail),
    [file.submit_hod_candidates, myEmail],
  );

  const selectedHod = useMemo(
    () => submitHodCandidates.find((c) => c.user_id === submitHodId),
    [submitHodCandidates, submitHodId],
  );

  const hasPadAndTansad = Boolean((file.file_reference_pad || "").trim() && (file.file_reference_tansad || "").trim());

  const submitPrimary = perms.can_submit_to_hod && (hasPadAndTansad || !perms.can_update_declaration_refs);
  const submitInMore = perms.can_submit_to_hod && !submitPrimary;
  // Same rule as Thosmamis: Update status is the primary button only when
  // nothing else is (no respond / submit / transfer); otherwise it lives in Actions.
  const statusPrimary = perms.can_update_status && !perms.can_accept_reject && !submitPrimary && !perms.can_transfer;
  const statusInMore = perms.can_update_status && !statusPrimary;

  const transferBlurb = useMemo(
    () => transferModalBlurb(file, transferRouteSplit),
    [file, transferRouteSplit],
  );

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
    setSubmitHodId(submitHodCandidates.length === 1 ? submitHodCandidates[0].user_id : "");
    setErr(null);
    setSubmitOpen(true);
  }

  function openTransfer() {
    setTransferUserId("");
    setTransferDeptId("");
    setRouteMode("");
    setErr(null);
    setTransferOpen(true);
  }

  function openStatus() {
    setStatusForm({ status_id: "", rejection_notes: "" });
    setErr(null);
    setStatusOpen(true);
  }

  function openRefs() {
    setRefsForm({ pad: file.file_reference_pad ?? "", tansad: file.file_reference_tansad ?? "" });
    setErr(null);
    setRefsOpen(true);
  }

  function openFinancials() {
    setFinancialsForm(financialsFormFromFile(file));
    setErr(null);
    setFinancialsOpen(true);
  }

  function openEdit() {
    setEditForm(editFormFromFile(file));
    setErr(null);
    setEditOpen(true);
  }

  async function downloadReport(kind: "clearance" | "financial") {
    setPdfBusy(kind);
    setErr(null);
    try {
      const path = kind === "clearance"
        ? `/api/v1/clearance-files/${fileId}/clearance-report/`
        : `/api/v1/clearance-files/${fileId}/financial-report/`;
      // "406/2026" cannot be a file name; the server names it the same way.
      const name = `file-${file.file_number}-${file.file_year}_${kind}.pdf`;
      await downloadFile(path, name);
    } catch {
      setErr("Could not download the report.");
    } finally {
      setPdfBusy(null);
    }
  }

  const hasPrimary = perms.can_accept_reject || submitPrimary || perms.can_transfer || statusPrimary;
  const hasMore = submitInMore || statusInMore || perms.can_edit_file;
  const padPrimary = Boolean(perms.can_update_declaration_refs && !hasPrimary && !hasMore);

  return {
    busy,
    err,
    setErr,
    perms,
    hasPrimary,
    hasMore,
    padPrimary,
    submitPrimary,
    submitInMore,
    statusPrimary,
    statusInMore,
    transferBlurb,
    selectedTransfer,
    selectedStatus,
    selectedHod,
    submitHodCandidates,
    transferOpen,
    setTransferOpen,
    transferConfirmOpen,
    setTransferConfirmOpen,
    transferUserId,
    setTransferUserId,
    transferDeptId,
    setTransferDeptId,
    routeMode,
    setRouteMode,
    transferRouteSplit,
    routedCandidates,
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
    editOpen,
    setEditOpen,
    financialsOpen,
    setFinancialsOpen,
    financialsForm,
    setFinancialsForm,
    openFinancials,
    editForm,
    setEditForm,
    pdfBusy,
    catalog,
    run,
    openSubmit,
    openTransfer,
    openStatus,
    openRefs,
    openEdit,
    downloadReport,
    fileId,
    file,
  };
}

export type ClearanceWorkflowState = ReturnType<typeof useClearanceFileWorkflow>;

export function ClearanceFileActionBar({ wf }: { wf: ClearanceWorkflowState }) {
  const { perms, busy, submitPrimary, submitInMore, statusPrimary, statusInMore, padPrimary } = wf;

  const primary = useMemo(() => {
    const items: DetailActionItem[] = [];
    if (perms.can_accept_reject) {
      items.push({
        id: "respond",
        label: "Respond to transfer",
        shortLabel: "Respond",
        onClick: () => { wf.setErr(null); wf.setRespondOpen(true); },
      });
    }
    if (submitPrimary) {
      items.push({ id: "submit-hod", label: "Submit to HOD", onClick: wf.openSubmit });
    }
    if (perms.can_transfer) {
      items.push({ id: "transfer", label: "Transfer file", onClick: wf.openTransfer });
    }
    if (statusPrimary) {
      items.push({ id: "update-status", label: "Update status", onClick: wf.openStatus });
    }
    if (padPrimary) {
      items.push({ id: "update-refs", label: "Update PAD/TANSAD", onClick: wf.openRefs });
    }
    return items;
  }, [perms, submitPrimary, statusPrimary, padPrimary, wf]);

  const overflow = useMemo(() => {
    const items: DetailActionItem[] = [];
    if (perms.can_edit_file) {
      items.push({ id: "edit", label: "Edit file", onClick: wf.openEdit });
    }
    if (perms.can_edit_financials) {
      items.push({
        id: "financials",
        label: financialsRecorded(wf.file) ? "Edit financials" : "Record financials",
        onClick: wf.openFinancials,
      });
    }
    if (submitInMore) {
      items.push({ id: "submit-hod-more", label: "Submit to HOD", onClick: wf.openSubmit });
    }
    if (statusInMore) {
      items.push({ id: "update-status-more", label: "Update status", onClick: wf.openStatus });
    }
    if (perms.can_update_declaration_refs && !padPrimary) {
      items.push({ id: "update-refs-more", label: "Update PAD/TANSAD", onClick: wf.openRefs });
    }
    items.push({
      id: "financial-report",
      label: "Financial report PDF",
      disabled: wf.pdfBusy !== null,
      loading: wf.pdfBusy === "financial",
      onClick: () => wf.downloadReport("financial"),
    });
    items.push({
      id: "clearance-report",
      label: "Clearance report PDF",
      disabled: wf.pdfBusy !== null,
      loading: wf.pdfBusy === "clearance",
      onClick: () => wf.downloadReport("clearance"),
    });
    return items;
  }, [perms, submitInMore, statusInMore, padPrimary, wf]);

  return <DetailActions primary={primary} overflow={overflow} disabled={busy} />;
}

export function ClearanceFileWorkflowModals({ wf }: { wf: ClearanceWorkflowState }) {
  const { file, fileId, perms, busy, run, transferBlurb, selectedTransfer, selectedStatus, selectedHod, catalog } = wf;
  const skipOps = Boolean(file.routing_policy?.skip_operations);
  const declarationSplit = wf.transferRouteSplit && file.status_department_type === "Declaration";
  const operationsSplit = wf.transferRouteSplit && file.status_department_type === "Operation";

  return (
    <>
      <Modal open={wf.transferOpen} onClose={() => wf.setTransferOpen(false)} title="Transfer file" subtitle={transferBlurb} overflow="visible">
        <form onSubmit={(e) => { e.preventDefault(); if (!wf.transferUserId) return; wf.setTransferConfirmOpen(true); }} className="space-y-4">
          {declarationSplit && (
            <Select
                label="Route to"
                required
                value={wf.routeMode}
                onChange={(e) => {
                  wf.setRouteMode(e.target.value as TransferRouteMode);
                  wf.setTransferUserId("");
                  wf.setTransferDeptId("");
                }}
              >
                <option value="">Select route…</option>
                <option value="declaration_staff">Declaration staff</option>
                {skipOps ? (
                  <option value="finance">Finance</option>
                ) : (
                  <option value="operations_hod">Operations HOD</option>
                )}
              </Select>
          )}
          {operationsSplit && (
            <Select
                label="Route to"
                required
                value={wf.routeMode}
                onChange={(e) => {
                  wf.setRouteMode(e.target.value as TransferRouteMode);
                  wf.setTransferUserId("");
                  wf.setTransferDeptId("");
                }}
              >
                <option value="">Select route…</option>
                <option value="operations_staff">Operations staff</option>
                <option value="finance">Finance</option>
              </Select>
          )}
          <SearchableSelect
            label="Recipient"
            placeholder={wf.transferRouteSplit && !wf.routeMode ? "Select a route first…" : "Search staff…"}
            value={wf.transferUserId}
            disabled={wf.transferRouteSplit && !wf.routeMode}
            options={wf.routedCandidates.map((c) => ({
              value: c.user_id,
              label: `${c.display_name}${c.is_hod ? " (HOD)" : ""}`,
              description: c.department_name ?? "No department",
            }))}
            onChange={(id) => {
              wf.setTransferUserId(id);
              const c = wf.routedCandidates.find((x) => x.user_id === id);
              wf.setTransferDeptId(c?.department_id ?? "");
            }}
            emptyHint="No eligible recipients yet. Assign staff on the Team page, then try again."
          />
          {wf.routedCandidates.length === 0 && !(wf.transferRouteSplit && !wf.routeMode) && (
            <p className="text-sm text-ink-500">
              No eligible recipients yet. Assign Declaration staff (and Operations or Finance HODs for later lanes) on the Team page, then try again.
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => wf.setTransferOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!wf.transferUserId || (wf.transferRouteSplit && !wf.routeMode)}>Continue</Button>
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
        subtitle={file.bl_number ? `BL ${file.bl_number}` : file.file_ref}
        question={`Send this file to ${selectedTransfer?.display_name ?? "the recipient"}? They will receive it in their queue.`}
        confirmLabel="Confirm transfer"
        loading={busy}
      >
        {selectedTransfer && (
          <p>Recipient: <span className="font-semibold text-ink-900">{selectedTransfer.display_name}</span>
            {selectedTransfer.department_name ? ` · ${selectedTransfer.department_name}` : ""}</p>
        )}
      </ConfirmModal>

      <Modal open={wf.respondOpen} onClose={() => wf.setRespondOpen(false)} title="Respond to transfer"
        subtitle={file.bl_number ? `BL ${file.bl_number}` : "A clearance file is waiting for your decision."}>
        <p className="text-sm leading-relaxed text-ink-600">
          Someone transferred this file to you. Accept to take ownership and work it in your queue, or reject it with a reason so it returns to the sender.
        </p>
        <div className="mt-4">
          <ModalQuestion>Do you want to accept this file into your queue?</ModalQuestion>
        </div>
        <ModalActions>
          <Button variant="ghost" onClick={() => wf.setRespondOpen(false)} disabled={busy}>Close</Button>
          <Button variant="danger" onClick={() => { wf.setRejectReason(""); wf.setRejectOpen(true); }} disabled={busy}>Reject</Button>
          <Button onClick={() => wf.setAcceptConfirmOpen(true)} disabled={busy}>Accept</Button>
        </ModalActions>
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
        subtitle={file.bl_number ? `BL ${file.bl_number}` : file.file_ref}
        question="Accept this file? You will become the current holder."
        confirmLabel="Accept file"
        loading={busy}
      />
      <Modal open={wf.rejectOpen} onClose={() => wf.setRejectOpen(false)} title="Reject transfer"
        subtitle="The file goes back to the sender with your reason." tone="danger">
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
          <TextArea label="Rejection reason" required value={wf.rejectReason} onChange={(e) => wf.setRejectReason(e.target.value)} rows={3} placeholder="Why are you rejecting this transfer?" />
          <ModalQuestion tone="danger">Reject this transfer? The file returns to the sender.</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => wf.setRejectOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={busy}>Reject transfer</Button>
          </ModalActions>
        </form>
      </Modal>

      <Modal open={wf.submitOpen} onClose={() => wf.setSubmitOpen(false)} title="Submit to HOD"
        subtitle={submitToHodBlurb(file)} overflow="visible">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (wf.submitHodCandidates.length > 1 && !wf.submitHodId) return;
          wf.setSubmitConfirmOpen(true);
        }} className="space-y-4">
          {wf.submitHodCandidates.length > 1 && (
            <SearchableSelect
              label="Head of department"
              placeholder="Search HOD…"
              value={wf.submitHodId}
              options={wf.submitHodCandidates.map((h) => ({
                value: h.user_id,
                label: h.display_name,
                description: h.email,
              }))}
              onChange={(id) => wf.setSubmitHodId(id)}
            />
          )}
          {wf.submitHodCandidates.length === 0 && (
            <p className="text-sm text-ink-500">No HOD is configured for this department.</p>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setSubmitOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={wf.submitHodCandidates.length === 0}>Continue</Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        open={wf.submitConfirmOpen}
        onClose={() => wf.setSubmitConfirmOpen(false)}
        onConfirm={() => run(async () => {
          const hodId = wf.submitHodId || wf.submitHodCandidates[0]?.user_id;
          await api.post(`/api/v1/clearance-files/${fileId}/submit/`, hodId ? { to_user_id: hodId } : {});
          wf.setSubmitConfirmOpen(false);
          wf.setSubmitOpen(false);
        })}
        title="Confirm submit to HOD"
        subtitle={file.bl_number ? `BL ${file.bl_number}` : file.file_ref}
        question={`Submit this file to ${selectedHod?.display_name ?? wf.submitHodCandidates[0]?.display_name ?? "HOD"} for review?`}
        confirmLabel="Submit to HOD"
        loading={busy}
      />

      <Modal open={wf.statusOpen} onClose={() => wf.setStatusOpen(false)} title="Update clearance status"
        subtitle={`Showing ${file.status_department_type} status options for your current workflow lane.`}
        overflow="visible">
        <form onSubmit={(e) => { e.preventDefault(); if (!wf.statusForm.status_id) return; wf.setStatusConfirmOpen(true); }} className="space-y-4">
          <SearchableSelect
            label="Status"
            placeholder={catalog.length ? "Search status…" : "Loading…"}
            value={wf.statusForm.status_id}
            loadingOptions={!catalog.length}
            options={catalog.map((s) => ({
              value: s.id,
              label: titleCase(s.name),
            }))}
            onChange={(id) => wf.setStatusForm((p) => ({ ...p, status_id: id }))}
            emptyHint={`No ${file.status_department_type.toLowerCase()} statuses yet.`}
          />
          <TextArea label="Rejection notes (optional)" value={wf.statusForm.rejection_notes} onChange={(e) => wf.setStatusForm((p) => ({ ...p, rejection_notes: e.target.value }))} rows={3} placeholder="Notes if status is rejection…" />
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
        subtitle={`Current status: ${titleCase(file.latest_clearance_status) || "none yet"}`}
        question={`Save status as “${titleCase(selectedStatus?.name) || "selected"}”?`}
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
          <Field label="PAD" placeholder="Enter the PAD number" value={wf.refsForm.pad} onChange={(e) => wf.setRefsForm((p) => ({ ...p, pad: e.target.value }))} />
          <Field label="TANSAD" placeholder="Enter the TANSAD number" value={wf.refsForm.tansad} onChange={(e) => wf.setRefsForm((p) => ({ ...p, tansad: e.target.value }))} />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => wf.setRefsOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Save references</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={wf.editOpen}
        onClose={() => wf.setEditOpen(false)}
        title="Edit clearance file"
        subtitle="Before the first transfer, only Declaration office users may change these fields."
        size="lg"
      >
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!wf.editForm.description.trim()) {
            wf.setErr("File description is required.");
            return;
          }
          run(async () => {
            await api.patch(`/api/v1/clearance-files/${fileId}/`, {
              client: wf.editForm.client,
              description: wf.editForm.description.trim(),
              bl_number: wf.editForm.bl_number,
              other_reference: wf.editForm.other_reference,
              sub_client: wf.editForm.sub_client,
              client_invoice_number: wf.editForm.client_invoice_number,
              container_or_chasis: wf.editForm.container_or_chasis,
              file_type: wf.editForm.file_type || null,
              clearance_sub_type: wf.editForm.clearance_sub_type || null,
              opened_date: wf.editForm.opened_date || null,
              vessel_arrived_on: wf.editForm.vessel_arrived_on || null,
              priority: wf.editForm.priority,
              quotation_agreed: parseAmountFromDisplay(wf.editForm.quotation_agreed) || "0",
              agency_fee: parseAmountFromDisplay(wf.editForm.agency_fee) || "0",
              debt_note: parseAmountFromDisplay(wf.editForm.debt_note) || "0",
              dollar_rate: parseAmountFromDisplay(wf.editForm.dollar_rate) || null,
              currency: wf.editForm.currency,
            });
            wf.setEditOpen(false);
          });
        }} className="space-y-4">
          <SearchableSelect
            label="Client *"
            placeholder="Search client…"
            value={wf.editForm.client}
            onChange={(v) => wf.setEditForm((p) => ({ ...p, client: v }))}
            endpoint="/api/v1/clients/"
            minSearchLength={0}
            formatLabel={formatClientName}
            mapItem={(c: { id: string; name: string }) => toClientSelectOption(c)}
            initialOption={file.client ? { value: file.client, label: formatClientName(file.client_name) || file.client_name } : null}
          />
          <TextArea label="Goods description *" placeholder="What is being cleared, e.g. 2 × 40ft containers of solar panels" required rows={3} value={wf.editForm.description} onChange={(e) => wf.setEditForm((p) => ({ ...p, description: e.target.value }))} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Bill of lading (BL) number" placeholder="e.g. MEDU1234567" value={wf.editForm.bl_number} onChange={(e) => wf.setEditForm((p) => ({ ...p, bl_number: e.target.value }))} />
            <Field label="Client invoice number" placeholder="e.g. INV-00421" value={wf.editForm.client_invoice_number} onChange={(e) => wf.setEditForm((p) => ({ ...p, client_invoice_number: e.target.value }))} />
            <Field label="Sub client" placeholder="The client's own customer the goods are for" value={wf.editForm.sub_client} onChange={(e) => wf.setEditForm((p) => ({ ...p, sub_client: e.target.value }))} />
            <Field label="Other reference" placeholder="Any other reference for this file" value={wf.editForm.other_reference} onChange={(e) => wf.setEditForm((p) => ({ ...p, other_reference: e.target.value }))} />
          </div>
          <ClearanceTypePicker
            fileType={wf.editForm.file_type}
            subType={wf.editForm.clearance_sub_type}
            onChange={(next) => wf.setEditForm((p) => ({ ...p, file_type: next.fileType, clearance_sub_type: next.subType }))}
          />
          <TextArea label="Containers / chassis" rows={4} placeholder="Separate with commas, e.g. MSCU1234567, TCLU7654321 or chassis JTDBR32E720123456, JN1AZ4EH3BM012345" value={wf.editForm.container_or_chasis} onChange={(e) => wf.setEditForm((p) => ({ ...p, container_or_chasis: e.target.value }))} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DatePicker
              label="ETA"
              value={wf.editForm.opened_date}
              onValueChange={(v) => wf.setEditForm((p) => ({ ...p, opened_date: v }))}
            />
            <DatePicker
              label="Vessel arrived on"
              value={wf.editForm.vessel_arrived_on}
              maxDate={new Date().toISOString().slice(0, 10)}
              onValueChange={(v) => wf.setEditForm((p) => ({ ...p, vessel_arrived_on: v }))}
            />
            <Select label="Priority" value={wf.editForm.priority}
              onChange={(e) => wf.setEditForm((p) => ({ ...p, priority: e.target.value }))}>
              <option value="standard">Standard</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
            <AmountInput label="Agreed quote" currency={wf.editForm.currency} value={wf.editForm.quotation_agreed} onValueChange={(v) => wf.setEditForm((p) => ({ ...p, quotation_agreed: v }))} />
            <AmountInput label="Agency fee + VAT" currency={wf.editForm.currency} value={wf.editForm.agency_fee} onValueChange={(v) => wf.setEditForm((p) => ({ ...p, agency_fee: v }))} />
            <AmountInput label="Debt note" currency={wf.editForm.currency} value={wf.editForm.debt_note} error={debtNoteError(wf.editForm)} onValueChange={(v) => wf.setEditForm((p) => ({ ...p, debt_note: v }))} />
            <AmountInput label="Exchange rate (TZS per USD)" currency="" value={wf.editForm.dollar_rate} onValueChange={(v) => wf.setEditForm((p) => ({ ...p, dollar_rate: v }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => wf.setEditOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy} disabled={!wf.editForm.client || !wf.editForm.description.trim() || Boolean(debtNoteError(wf.editForm))}>Save file</Button>
          </div>
        </form>
      </Modal>
      <Modal open={wf.financialsOpen} onClose={() => wf.setFinancialsOpen(false)}
        title={financialsRecorded(file) ? "Edit financials" : "Record financials"}
        subtitle="What the client is billed for this file. Finance can update these at any stage.">
        <form onSubmit={(e) => {
          e.preventDefault();
          const f = wf.financialsForm;
          if (debtNoteError(f)) return;
          run(async () => {
            await api.patch(`/api/v1/clearance-files/${fileId}/financials/`, {
              currency: f.currency,
              quotation_agreed: parseAmountFromDisplay(f.quotation_agreed) || "0",
              agency_fee: parseAmountFromDisplay(f.agency_fee) || "0",
              debt_note: parseAmountFromDisplay(f.debt_note) || "0",
              dollar_rate: parseAmountFromDisplay(f.dollar_rate) || null,
            });
            wf.setFinancialsOpen(false);
          });
        }} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Currency" required value={wf.financialsForm.currency}
              onChange={(e) => {
                const currency = e.target.value;
                wf.setFinancialsForm((p) => ({
                  ...p,
                  currency,
                  quotation_agreed: maskAmountInput(p.quotation_agreed, currency),
                  agency_fee: maskAmountInput(p.agency_fee, currency),
                  debt_note: maskAmountInput(p.debt_note, currency),
                }));
              }}>
              <option value="USD">USD</option>
              <option value="TZS">TZS</option>
              <option value="ZMW">ZMW</option>
            </Select>
            <AmountInput label="Exchange rate (TZS per USD)" currency="" placeholder="e.g. 2,550"
              hint={file.dollar_rate ? undefined : "Defaults to the workspace rate when the file is created."}
              value={wf.financialsForm.dollar_rate}
              onValueChange={(v) => wf.setFinancialsForm((p) => ({ ...p, dollar_rate: v }))} />
            <AmountInput label="Agreed quote" currency={wf.financialsForm.currency}
              value={wf.financialsForm.quotation_agreed}
              onValueChange={(v) => wf.setFinancialsForm((p) => ({ ...p, quotation_agreed: v }))} />
            <AmountInput label="Agency fee (incl. VAT 18%)" currency={wf.financialsForm.currency}
              hint={(() => {
                const total = parseFloat(parseAmountFromDisplay(wf.financialsForm.agency_fee) || "0");
                if (!(total > 0)) return undefined;
                const before = total / 1.18;
                const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                return `${fmt(before)} + VAT ${fmt(total - before)}`;
              })()}
              value={wf.financialsForm.agency_fee}
              onValueChange={(v) => wf.setFinancialsForm((p) => ({ ...p, agency_fee: v }))} />
            <AmountInput label="Debt note" currency={wf.financialsForm.currency}
              hint="Added on top of the agreed quote or the agency fee."
              error={debtNoteError(wf.financialsForm)}
              value={wf.financialsForm.debt_note}
              onValueChange={(v) => wf.setFinancialsForm((p) => ({ ...p, debt_note: v }))} />
          </div>
          {wf.err && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{wf.err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => wf.setFinancialsOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy} disabled={Boolean(debtNoteError(wf.financialsForm))}>Save financials</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
