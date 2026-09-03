"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Card, Badge, Field, PageLoader } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconShield, IconArrowRight } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";

interface InBondFile {
  id: string; reference_number: string; client_name: string; bl_number: string;
  tansad_number: string; pad_number: string; number_of_units: number; location: string;
  close_status: string; chassis_count: number; released_count: number; exited_count: number;
}
interface Chassis { id: string; chassis_number: string; released: boolean; exited: boolean }
interface Extension { id: string; extension_number: number; period_start: string; period_end: string; extension_status: string }
interface ExBond { id: string; pad_number: string; number_of_units: number; released_date: string | null }

export default function InBondFileDetail() {
  const { id } = useParams<{ id: string }>();
  const [file, setFile] = useState<InBondFile | null>(null);
  const [chassis, setChassis] = useState<Chassis[]>([]);
  const [extensions, setExtensions] = useState<Extension[]>([]);
  const [exbonds, setExbonds] = useState<ExBond[]>([]);
  const [newChassis, setNewChassis] = useState("");
  const [newExt, setNewExt] = useState({ extension_number: "", period_start: "", period_end: "" });
  const [newExbond, setNewExbond] = useState({ pad_number: "", number_of_units: "", released_date: "" });
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get(`/api/v1/in-bond-files/${id}/`).then((r) => setFile(r.data)).catch(() => {});
    api.get(`/api/v1/chassis-units/?inbond_file=${id}`).then((r) => setChassis(apiList(r.data))).catch(() => setChassis([]));
    api.get(`/api/v1/bond-extensions/?inbond_file=${id}`).then((r) => setExtensions(apiList(r.data))).catch(() => setExtensions([]));
    api.get(`/api/v1/ex-bond-files/?inbond_file=${id}`).then((r) => setExbonds(apiList(r.data))).catch(() => setExbonds([]));
  };
  useEffect(() => { if (id) load(); }, [id]);

  async function addChassis(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setSaving(true);
    try {
      await api.post("/api/v1/chassis-units/", { inbond_file: id, chassis_number: newChassis });
      setNewChassis(""); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't add chassis unit."); }
    finally { setSaving(false); }
  }

  async function chassisAction(c: Chassis, action: "release" | "exit") {
    setErr(null);
    try { await api.post(`/api/v1/chassis-units/${c.id}/${action}/`); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? `Couldn't ${action} unit.`); }
  }

  async function addExtension(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setSaving(true);
    try {
      await api.post("/api/v1/bond-extensions/", { inbond_file: id, ...newExt });
      setNewExt({ extension_number: "", period_start: "", period_end: "" }); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't add extension."); }
    finally { setSaving(false); }
  }

  async function extensionAction(ext: Extension, action: "approve" | "reject") {
    setErr(null);
    try { await api.post(`/api/v1/bond-extensions/${ext.id}/${action}/`); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't update extension."); }
  }

  async function addExbond(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setSaving(true);
    try {
      await api.post("/api/v1/ex-bond-files/", { inbond_file: id, ...newExbond });
      setNewExbond({ pad_number: "", number_of_units: "", released_date: "" }); load();
    } catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't add ex-bond record."); }
    finally { setSaving(false); }
  }

  if (!file) return <PageLoader />;

  return (
    <div>
      <div className="mb-4">
        <Link href="/bond" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Back to in-bond files</Link>
      </div>

      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconShield className="h-3.5 w-3.5 text-brand-500" /> In-bond file
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{file.reference_number}</div>
            <div className="mt-1 text-sm text-ink-500">{formatClientName(file.client_name) || file.client_name}</div>
          </div>
          <Badge value={file.close_status} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">B/L number</div><div className="text-sm font-medium text-ink-800">{file.bl_number || "—"}</div></div>
          <div><div className="text-xs text-ink-400">TANSAD</div><div className="text-sm font-medium text-ink-800">{file.tansad_number || "—"}</div></div>
          <div><div className="text-xs text-ink-400">PAD</div><div className="text-sm font-medium text-ink-800">{file.pad_number || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Location</div><div className="text-sm font-medium capitalize text-ink-800">{file.location}</div></div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <div className="text-lg font-bold text-ink-900">{file.chassis_count}</div>
            <div className="text-xs text-ink-400">Chassis</div>
          </div>
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <div className="text-lg font-bold text-ink-900">{file.released_count}</div>
            <div className="text-xs text-ink-400">Released</div>
          </div>
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <div className="text-lg font-bold text-ink-900">{file.exited_count}</div>
            <div className="text-xs text-ink-400">Exited</div>
          </div>
        </div>
      </Card>

      {err && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{err}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold text-ink-900">Chassis units</h2>
          <div className="space-y-2">
            {chassis.length === 0 && <p className="text-sm text-ink-400">No chassis units yet.</p>}
            {chassis.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2">
                <div>
                  <div className="text-sm font-medium text-ink-800">{c.chassis_number}</div>
                  <div className="flex gap-1.5">
                    <Badge value={c.released ? "released" : "pending"} />
                    {c.exited && <Badge value="exited" />}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!c.released && <Button variant="ghost" onClick={() => chassisAction(c, "release")} className="px-3 py-1.5 text-xs">Release</Button>}
                  {c.released && !c.exited && <Button variant="ghost" onClick={() => chassisAction(c, "exit")} className="px-3 py-1.5 text-xs">Mark exited</Button>}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={addChassis} className="mt-4 flex gap-2">
            <Field label="" placeholder="Chassis number" value={newChassis} onChange={(e) => setNewChassis(e.target.value)} required className="flex-1" />
            <Button type="submit" loading={saving} className="self-end">Add</Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-semibold text-ink-900">Extensions</h2>
          <div className="space-y-2">
            {extensions.length === 0 && <p className="text-sm text-ink-400">No extension requests yet.</p>}
            {extensions.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2">
                <div>
                  <div className="text-sm font-medium text-ink-800">#{e.extension_number} · {e.period_start} → {e.period_end}</div>
                  <Badge value={e.extension_status} />
                </div>
                {e.extension_status === "pending" && (
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => extensionAction(e, "approve")} className="px-3 py-1.5 text-xs">Approve</Button>
                    <Button variant="ghost" onClick={() => extensionAction(e, "reject")} className="px-3 py-1.5 text-xs">Reject</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={addExtension} className="mt-4 grid grid-cols-3 gap-2">
            <Field label="" type="number" placeholder="#" required value={newExt.extension_number}
              onChange={(e) => setNewExt({ ...newExt, extension_number: e.target.value })} />
            <Field label="" type="date" required value={newExt.period_start}
              onChange={(e) => setNewExt({ ...newExt, period_start: e.target.value })} />
            <Field label="" type="date" required value={newExt.period_end}
              onChange={(e) => setNewExt({ ...newExt, period_end: e.target.value })} />
            <Button type="submit" loading={saving} className="col-span-3">Request extension</Button>
          </form>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 font-semibold text-ink-900">Ex-bond releases</h2>
        <div className="space-y-2">
          {exbonds.length === 0 && <p className="text-sm text-ink-400">Nothing released from this bond yet.</p>}
          {exbonds.map((x) => (
            <div key={x.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
              <span className="font-medium text-ink-800">{x.pad_number || "—"}</span>
              <span className="text-ink-500">{x.number_of_units} units</span>
              <span className="text-ink-500">{x.released_date ?? "—"}</span>
            </div>
          ))}
        </div>
        <form onSubmit={addExbond} className="mt-4 grid grid-cols-4 gap-2">
          <Field label="" placeholder="PAD number" value={newExbond.pad_number}
            onChange={(e) => setNewExbond({ ...newExbond, pad_number: e.target.value })} />
          <Field label="" type="number" placeholder="Units" value={newExbond.number_of_units}
            onChange={(e) => setNewExbond({ ...newExbond, number_of_units: e.target.value })} />
          <Field label="" type="date" value={newExbond.released_date}
            onChange={(e) => setNewExbond({ ...newExbond, released_date: e.target.value })} />
          <Button type="submit" loading={saving} className="flex items-center justify-center gap-1">Record release <IconArrowRight className="h-3.5 w-3.5" /></Button>
        </form>
      </Card>

      <div className="mt-6">
        <DocumentsPanel appLabel="bond" modelName="inbondfile" objectId={file.id} />
      </div>
    </div>
  );
}
