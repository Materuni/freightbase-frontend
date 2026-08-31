import { Card } from "@/components/primitives";
import { WorkflowTimeline } from "@/components/WorkflowStepper";
import type { ClearanceFileDetail } from "@/components/clearance/types";

const STAGES = [
  { key: "created", label: "Created" },
  { key: "documents", label: "Documents" },
  { key: "review", label: "Review" },
  { key: "approval", label: "Approval" },
  { key: "payment", label: "Payment" },
  { key: "released", label: "Released" },
];

function stageIndex(file: ClearanceFileDetail) {
  const status = file.file_status.toLowerCase();
  const department = file.status_department_type.toLowerCase();
  if (["released", "completed", "closed"].some((value) => status.includes(value))) return 5;
  if (department.includes("finance")) return 4;
  if (department.includes("operation")) return 3;
  if (department.includes("declaration") || file.current_stage) return 2;
  if (file.creation_documents.length > 0) return 1;
  return 0;
}

function nextAction(file: ClearanceFileDetail) {
  const permissions = file.action_permissions;
  if (permissions.can_accept_reject) return "Accept or reject the assignment";
  if (permissions.can_update_declaration_refs && (!file.file_reference_pad || !file.file_reference_tansad)) return "Add PAD and TANSAD references";
  if (permissions.can_submit_to_hod) return "Submit the file to the HOD";
  if (permissions.can_update_status) return "Update the operational status";
  if (permissions.can_transfer) return "Transfer to the next responsible person";
  if (permissions.can_upload_documents) return "Upload supporting documents";
  return "Waiting for the next workflow action";
}

function blockingIssue(file: ClearanceFileDetail) {
  if (file.stage_due_at && new Date(file.stage_due_at).getTime() < Date.now()) return "Stage deadline has passed";
  if (file.action_permissions.can_update_declaration_refs && (!file.file_reference_pad || !file.file_reference_tansad)) return "PAD or TANSAD reference is missing";
  return "No blocking issue";
}

function latestActivity(file: ClearanceFileDetail) {
  const events = [
    ...file.operational_status_events.map((event) => ({ at: event.created_at, label: `${event.status_name} by ${event.changed_by_name || event.changed_by_email || "team member"}` })),
    ...file.transfers.map((transfer) => ({ at: transfer.created_at, label: transfer.description || `Transferred to ${transfer.to_user_name || transfer.to_user_email || "next owner"}` })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return events[0]?.label || "File created";
}

export function ClearanceWorkflowOverview({ file }: { file: ClearanceFileDetail }) {
  const current = stageIndex(file);
  const overdue = file.stage_due_at && new Date(file.stage_due_at).getTime() < Date.now();
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-ink-100 px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="ui-section-title text-ink-900">Clearance workflow</h2>
            <p className="ui-supporting mt-0.5 text-ink-400">Current stage: {file.current_stage_name || STAGES[current].label}</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{current + 1} of {STAGES.length}</span>
        </div>
        <div className="mt-4"><WorkflowTimeline steps={STAGES} current={current} /></div>
      </div>
      <div className="grid gap-px bg-ink-100 sm:grid-cols-2 xl:grid-cols-4">
        <WorkflowFact label="Next required action" value={nextAction(file)} emphasis />
        <WorkflowFact label="Responsible person" value={file.assigned_to_name || file.assigned_to_email || "Unassigned"} />
        <WorkflowFact label="Stage deadline" value={file.stage_due_at ? new Date(file.stage_due_at).toLocaleString() : "No deadline set"} danger={Boolean(overdue)} />
        <WorkflowFact label="Blocking issue" value={blockingIssue(file)} danger={blockingIssue(file) !== "No blocking issue"} />
      </div>
      <div className="border-t border-ink-100 bg-ink-50/60 px-5 py-3 text-xs text-ink-500">
        <span className="font-semibold text-ink-700">Latest activity:</span> {latestActivity(file)}
      </div>
    </Card>
  );
}

function WorkflowFact({ label, value, emphasis = false, danger = false }: { label: string; value: string; emphasis?: boolean; danger?: boolean }) {
  return (
    <div className="bg-white px-5 py-4">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${danger ? "text-error-600" : emphasis ? "text-brand-700" : "text-ink-800"}`}>{value}</div>
    </div>
  );
}
