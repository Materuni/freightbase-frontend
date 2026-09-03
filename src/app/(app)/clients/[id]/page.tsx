"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card, Badge, PageLoader } from "@/components/primitives";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { DetailActions } from "@/components/DetailActions";
import { EditClientModal } from "@/components/clients/EditClientModal";
import type { Client } from "@/components/clients/types";
import { IconUsers, IconLayers, IconInvoice, IconFile } from "@/components/icons";
import { formatClientName } from "@/lib/textFormatting";
import { firstApiList } from "@/lib/collections";

function money(n: number | string) { return "TZS " + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

function serviceLabel(serviceType: string) {
  if (serviceType === "clearance") return "Clearance";
  if (serviceType === "transport") return "Transport";
  if (serviceType === "both") return "Clearance & transport";
  return serviceType || "—";
}

export default function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const [client, setClient] = useState<Client | null>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [editOpen, setEditOpen] = useState(false);

  const loadClient = () => {
    if (!id) return;
    api.get(`/api/v1/clients/${id}/`).then((r) => setClient(r.data)).catch(() => {});
  };

  useEffect(() => {
    if (!id) return;
    loadClient();
    api.get(`/api/v1/clients/${id}/overview/`).then((r) => {
      const data = r.data ?? {};
      setTrips(firstApiList(data.trips, data.recent_trips));
      setInvoices(firstApiList(data.invoices, data.recent_invoices));
      setFiles(firstApiList(data.clearance_files, data.recent_clearance_files));
    }).catch(() => {
      api.get(`/api/v1/trips/?client=${id}`).then((r) => setTrips(firstApiList(r.data))).catch(() => setTrips([]));
      api.get(`/api/v1/invoices/?client=${id}`).then((r) => setInvoices(firstApiList(r.data))).catch(() => setInvoices([]));
      api.get(`/api/v1/clearance-files/?client=${id}`).then((r) => setFiles(firstApiList(r.data))).catch(() => setFiles([]));
    });
  }, [id]);

  if (!client) return <PageLoader />;

  const totalBilled = invoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalOutstanding = invoices.reduce((s, i) => s + (Number(i.total_amount || 0) - Number(i.paid_amount || 0)), 0);
  const addressLine = [client.physical_address, client.city, client.country].filter(Boolean).join(", ");

  return (
    <div>
      <Link href="/clients" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Clients</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconUsers className="h-3.5 w-3.5 text-brand-500" /> Client
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{formatClientName(client.name) || client.name}</div>
            <div className="mt-1 text-sm text-ink-500">{addressLine || "No address on file"}</div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge value={client.status === "suspended" ? "inactive" : client.status} />
              <Badge value={client.service_type} />
            </div>
          </div>
          <DetailActions
            primary={[{ id: "edit", label: "Edit", onClick: () => setEditOpen(true) }]}
          />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Email</div><div className="text-sm font-medium text-ink-800">{client.email || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Phone</div><div className="text-sm font-medium text-ink-800">{client.phone || "—"}</div></div>
          <div><div className="text-xs text-ink-400">TIN</div><div className="text-sm font-medium text-ink-800">{client.tin_number || "—"}</div></div>
          <div><div className="text-xs text-ink-400">Services</div><div className="text-sm font-medium text-ink-800">{serviceLabel(client.service_type)}</div></div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-ink-100 pt-4 sm:grid-cols-2">
          <div>
            <div className="text-xs text-ink-400">Physical address</div>
            <div className="text-sm font-medium text-ink-800">{client.physical_address || "—"}</div>
          </div>
          <div>
            <div className="text-xs text-ink-400">P.O. Box</div>
            <div className="text-sm font-medium text-ink-800">{client.postal_address || "—"}</div>
          </div>
          {client.notes ? (
            <div className="sm:col-span-2">
              <div className="text-xs text-ink-400">Notes</div>
              <div className="text-sm font-medium text-ink-800 whitespace-pre-wrap">{client.notes}</div>
            </div>
          ) : null}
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

      <EditClientModal
        open={editOpen}
        client={client}
        onClose={() => setEditOpen(false)}
        onDone={(updated) => {
          setClient(updated);
          setEditOpen(false);
        }}
      />
    </div>
  );
}
