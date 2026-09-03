"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Field, PageLoader } from "@/components/primitives";

interface WorkflowType { id: string; name: string; description: string }
interface Stage { id: string; name: string; order: number; sla_hours: number | null }

export default function WorkflowTypeDetail() {
  const { id } = useParams<{ id: string }>();
  const [wt, setWt] = useState<WorkflowType | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [form, setForm] = useState({ name: "", order: "", sla_hours: "" });
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get(`/api/v1/clearance-workflow-types/${id}/`).then((r) => { setWt(r.data); setStages(apiList(r.data?.stages)); }).catch(() => setStages([]));
  };
  useEffect(() => { if (id) load(); }, [id]);

  async function addStage(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setSaving(true);
    try {
      await api.post("/api/v1/clearance-stages/", { workflow_type: id, name: form.name, order: form.order || stages.length, sla_hours: form.sla_hours || null });
      setForm({ name: "", order: "", sla_hours: "" });
      load();
    } catch (e: any) {
      setErr(e.response?.data?.detail ?? "Couldn't add stage.");
    } finally { setSaving(false); }
  }

  async function removeStage(stageId: string) {
    await api.delete(`/api/v1/clearance-stages/${stageId}/`).catch(() => {});
    load();
  }

  if (!wt) return <PageLoader />;

  return (
    <div>
      <Link href="/clearance/workflow-types" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Workflow types</Link>
      <h1 className="mt-2 text-2xl font-bold text-ink-900">{wt.name}</h1>
      {wt.description && <p className="text-sm text-ink-500">{wt.description}</p>}

      <Card className="mt-6 p-5">
        <h2 className="mb-3 font-semibold text-ink-900">Stages, in order</h2>
        <div className="space-y-2">
          {stages.length === 0 && <p className="text-sm text-ink-400">No stages yet — a file can't start this workflow until at least one exists.</p>}
          {[...stages].sort((a, b) => a.order - b.order).map((s, i) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2">
              <div className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                <span className="text-sm font-medium text-ink-800">{s.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-ink-400">{s.sla_hours ? `${s.sla_hours}h SLA` : "no SLA"}</span>
                <button onClick={() => removeStage(s.id)} className="text-xs font-semibold text-error-600 hover:underline">Remove</button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={addStage} className="mt-4 grid grid-cols-4 gap-2">
          <Field label="" placeholder="Stage name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="col-span-2" />
          <Field label="" type="number" placeholder="Order" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
          <Field label="" type="number" placeholder="SLA hours" value={form.sla_hours} onChange={(e) => setForm({ ...form, sla_hours: e.target.value })} />
          <Button type="submit" loading={saving} className="col-span-4">Add stage</Button>
        </form>
        {err && <p className="mt-2 text-sm text-error-600">{err}</p>}
      </Card>
    </div>
  );
}
