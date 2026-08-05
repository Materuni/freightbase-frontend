"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, Badge } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconUsers, IconLayers, IconInvoice, IconFile } from "@/components/icons";

interface Client {
  id: string; name: string; email: string; phone: string; tin_number: string;
  service_type: string; city: string; country: string; status: string;
}

function money(n: number | string) { return "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

export default function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const [client, setClient] = useState<Client | null>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    api.get(`/api/v1/clients/${id}/`).then((r) => setClient(r.data)).catch(() => {});
    api.get(`/api/v1/trips/?client=${id}`).then((r) => setTrips(r.data.results ?? r.data)).catch(() => {});
    api.get(`/api/v1/invoices/?client=${id}`).then((r) => setInvoices(r.data.results ?? r.data)).catch(() => {});
    api.get(`/api/v1/clearance-files/?client=${id}`).then((r) => setFiles(r.data.results ?? r.data)).catch(() => {});
  }, [id]);

  if (!client) return <div className="text-sm text-ink-400">Loading…</div>;

  const totalBilled = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalOutstanding = invoices.reduce((s, i) => s + (Number(i.total_amount || 0) - Number(i.paid_amount || 0)), 0);

  return (
    <div>
      <Link href="/clients" className="text-sm font-semibold text-brand-600 hover:underline">← Clients</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconUsers className="h-3.5 w-3.5 text-brand-500" /> Client
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{client.name}</div>
            <div className="mt-1 text-sm text-ink-500">{client.city}{client.city && client.country ? ", " : ""}{client.country}</div>
          </div>
          <Badge value={client.service_type} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Email</div><div className="text-sm font-medium text-ink-800">{client.email || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Phone</div><div className="text-sm font-medium text-ink-800">{client.phone || "—"}</div></div>
          <div><div className="text-xs text-ink-400">TIN</div><div className="text-sm font-medium text-ink-800">{client.tin_number || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Status</div><Badge value={client.status} /></div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4">
          <div><div className="text-xs text-ink-400">Total billed</div><div className="text-lg font-bold text-ink-900">{money(totalBilled)}</div></div>
          <div><div className="text-xs text-ink-400">Outstanding</div><div className="text-lg font-bold text-accent-600">{money(totalOutstanding)}</div></div>
          <div><div className="text-xs text-ink-400">Trips</div><div className="text-lg font-bold text-ink-900">{trips.length}</div></div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconLayers className="h-4 w-4 text-brand-500" /> Trips</h2>
          <div className="space-y-2">
            {trips.length === 0 && <p className="text-sm text-ink-400">No trips yet.</p>}
            {trips.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
                <span className="font-medium text-ink-800">{t.reference}</span>
                <span className="text-ink-500">{t.origin} → {t.destination}</span>
                <Badge value={t.trip_status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconInvoice className="h-4 w-4 text-brand-500" /> Invoices</h2>
          <div className="space-y-2">
            {invoices.length === 0 && <p className="text-sm text-ink-400">No invoices yet.</p>}
            {invoices.slice(0, 8).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm">
                <span className="font-medium text-ink-800">{inv.invoice_number}</span>
                <span className="text-ink-500">{money(inv.total_amount)}</span>
                <Badge value={inv.invoice_status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><IconFile className="h-4 w-4 text-brand-500" /> Clearance files</h2>
        <div className="space-y-2">
          {files.length === 0 && <p className="text-sm text-ink-400">No clearance files yet.</p>}
          {files.slice(0, 8).map((f) => (
            <Link key={f.id} href={`/clearance/${f.id}`} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2 text-sm hover:bg-ink-50">
              <span className="font-medium text-brand-600">{f.file_number}</span>
              <span className="capitalize text-ink-500">{f.file_type}</span>
              <Badge value={f.file_status} />
            </Link>
          ))}
        </div>
      </Card>

      <div className="mt-6">
        <DocumentsPanel appLabel="directory" modelName="client" objectId={client.id} />
      </div>
    </div>
  );
}
