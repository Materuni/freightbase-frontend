"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconFile, IconArrowRight } from "@/components/icons";

interface ClearanceFile {
  id: string; file_number: string; client_name: string; file_type: string; file_status: string;
  workflow_type: string | null; workflow_type_name: string | null;
  current_stage: string | null; current_stage_name: string | null;
  stage_due_at: string | null; assigned_to_username: string | null;
}
interface WorkflowType { id: string; name: string; stages: { id: string; name: string; order: number }[] }
interface Member { id: string; username: string }
interface Event { id: string; stage_name: string | null; notes: string; changed_by_username: string | null; created_at: string }

function overdue(dueAt: string | null) {
  return !!dueAt && new Date(dueAt).getTime() < Date.now();
}

export default function ClearanceFileDetail() {
  const { id } = useParams<{ id: string }>();
  const [file, setFile] = useState<ClearanceFile | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [workflowTypes, setWorkflowTypes] = useState<WorkflowType[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    api.get(`/api/v1/clearance-files/${id}/`).then((r) => setFile(r.data)).catch(() => {});
    api.get(`/api/v1/clearance-status-events/?file=${id}`).then((r) => setEvents(r.data.results ?? r.data)).catch(() => {});
  };
  useEffect(() => {
    if (!id) return;
    load();
    api.get("/api/v1/clearance-workflow-types/").then((r) => setWorkflowTypes(r.data.results ?? r.data)).catch(() => {});
    api.get("/api/v1/auth/team/").then((r) => setMembers(r.data)).catch(() => {});
  }, [id]);

  async function startWorkflow(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post(`/api/v1/clearance-files/${id}/start_workflow/`, { workflow_type: selectedWorkflow });
      setStartOpen(false); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't start workflow."); }
    finally { setBusy(false); }
  }

  async function advance() {
    setErr(null);
    try { await api.post(`/api/v1/clearance-files/${id}/advance/`, {}); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't advance stage."); }
  }

  async function assign(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api.post(`/api/v1/clearance-files/${id}/assign/`, { user_id: selectedMember });
      setAssignOpen(false); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't assign."); }
    finally { setBusy(false); }
  }

  if (!file) return <div className="text-sm text-ink-400">Loading…</div>;

  const activeWorkflow = workflowTypes.find((w) => w.id === file.workflow_type);
  const stageIndex = activeWorkflow?.stages.findIndex((s) => s.id === file.current_stage) ?? -1;

  return (
    <div>
      <Link href="/clearance" className="text-sm font-semibold text-brand-600 hover:underline">← Clearance files</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconFile className="h-3.5 w-3.5 text-brand-500" /> Clearance file
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{file.file_number}</div>
            <div className="mt-1 text-sm text-ink-500">{file.client_name} · <span className="capitalize">{file.file_type}</span></div>
          </div>
          <Badge value={file.file_status} />
        </div>

        {!file.workflow_type ? (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50 px-4 py-3">
            <span className="text-sm text-amber-700">No workflow started yet — plain status tracking only.</span>
            <Button onClick={() => { setSelectedWorkflow(""); setErr(null); setStartOpen(true); }} className="whitespace-nowrap">Start workflow</Button>
          </div>
        ) : (
          <div className="mt-5">
            {activeWorkflow && (
              <div className="mb-3 flex items-center gap-1.5">
                {activeWorkflow.stages.map((s, i) => (
                  <div key={s.id} className="flex flex-1 items-center gap-1.5">
                    <div className={`h-1.5 flex-1 rounded-full ${i <= stageIndex ? "bg-brand-500" : "bg-ink-100"}`} title={s.name} />
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm text-ink-500">{file.workflow_type_name}</div>
                <div className="text-lg font-bold text-ink-900">{file.current_stage_name ?? "Complete"}</div>
                {file.stage_due_at && (
                  <div className={`text-xs ${overdue(file.stage_due_at) ? "font-semibold text-red-600" : "text-ink-400"}`}>
                    {overdue(file.stage_due_at) ? "Overdue since " : "Due "}{new Date(file.stage_due_at).toLocaleString()}
                  </div>
                )}
              </div>
              {file.current_stage && (
                <Button onClick={advance} className="flex items-center gap-1">Advance stage <IconArrowRight className="h-3.5 w-3.5" /></Button>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between rounded-xl border border-ink-100 px-4 py-3">
          <span className="text-sm text-ink-600">
            Assigned to <span className="font-medium text-ink-800">{file.assigned_to_username ?? "no one yet"}</span>
          </span>
          <Button variant="ghost" onClick={() => { setSelectedMember(""); setErr(null); setAssignOpen(true); }} className="px-3 py-1.5 text-xs">Assign</Button>
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold text-ink-900">History</h2>
          <div className="space-y-3">
            {events.length === 0 && <p className="text-sm text-ink-400">No activity yet.</p>}
            {events.map((e) => (
              <div key={e.id} className="border-l-2 border-brand-100 pl-3">
                <div className="text-sm font-medium text-ink-800">{e.stage_name ?? "Closed"}</div>
                {e.notes && <div className="text-xs text-ink-500">{e.notes}</div>}
                <div className="text-[11px] text-ink-400">{e.changed_by_username ?? "system"} · {new Date(e.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </Card>

        <DocumentsPanel appLabel="operations" modelName="clearancefile" objectId={file.id} />
      </div>

      <Modal open={startOpen} onClose={() => setStartOpen(false)} title="Start workflow">
        <form onSubmit={startWorkflow} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Workflow type</span>
            <select required value={selectedWorkflow} onChange={(e) => setSelectedWorkflow(e.target.value)}
              className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
              <option value="">Select…</option>
              {workflowTypes.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.stages.length} stages)</option>)}
            </select>
          </label>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setStartOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Starting…" : "Start"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign file">
        <form onSubmit={assign} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Team member</span>
            <select required value={selectedMember} onChange={(e) => setSelectedMember(e.target.value)}
              className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
              <option value="">Select…</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.username}</option>)}
            </select>
          </label>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Assigning…" : "Assign"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
