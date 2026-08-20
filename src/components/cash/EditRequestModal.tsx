"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useList } from "@/lib/useList";
import { Modal } from "@/components/Modal";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import { SearchableSelect } from "@/components/SearchableSelect";
import type { CashRequest } from "@/components/cash/types";
import { formatAmountForAPI, formatAmountForDisplay, maskAmountInput } from "@/lib/amountFormatting";

interface Lookup { id: string; name: string }

export function EditRequestModal({
  open,
  onClose,
  request,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  request: CashRequest | null;
  onDone: () => void;
}) {
  const email = useAuth((s) => s.email);
  const { items: categories } = useList<Lookup>("/api/v1/cash-categories/");
  const { items: providers } = useList<Lookup>("/api/v1/cash-service-providers/");

  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [serviceProvider, setServiceProvider] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [urgency, setUrgency] = useState("normal");
  const [method, setMethod] = useState("cash");
  const [clearanceFile, setClearanceFile] = useState("");
  const [trip, setTrip] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = request && request.approval_status === "pending" && request.requested_by_email === email;

  useEffect(() => {
    if (!open || !request) return;
    setDescription(request.description);
    setCategory(request.category ?? "");
    setServiceProvider(request.service_provider ?? "");
    setAmount(formatAmountForDisplay(request.amount_requested, request.currency));
    setCurrency(request.currency);
    setUrgency(request.urgency);
    setMethod(request.preferred_payment_method);
    setClearanceFile(request.clearance_file ?? "");
    setTrip(request.trip ?? "");
    setVehicle(request.vehicle ?? "");
    setError(null);
  }, [open, request]);

  if (!request || !canEdit) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        description,
        amount_requested: formatAmountForAPI(amount),
        currency,
        urgency,
        preferred_payment_method: method,
        category: category || null,
        service_provider: serviceProvider || null,
      };
      if (request!.is_file_request) payload.clearance_file = clearanceFile || null;
      if (request!.is_transportation_request) {
        payload.trip = trip || null;
        payload.vehicle = vehicle || null;
      }
      await api.patch(`/api/v1/cash-requests/${request!.id}/`, payload);
      onDone();
      onClose();
    } catch (err: any) {
      const d = err.response?.data;
      setError(typeof d?.detail === "string" ? d.detail : "Couldn't save changes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit request"
      subtitle={`${request.request_number} — change amounts or details before it is paid.`} size="lg">
      <form onSubmit={submit} className="space-y-4">
        {request.is_file_request && (
          <SearchableSelect label="Clearance file" value={clearanceFile} onChange={setClearanceFile}
            endpoint="/api/v1/clearance-files/"
            mapItem={(f: any) => ({ value: f.id, label: f.file_number, description: f.client_name })} />
        )}
        {request.is_transportation_request && (
          <>
            <SearchableSelect label="Trip" value={trip} onChange={setTrip} endpoint="/api/v1/trips/"
              mapItem={(t: any) => ({ value: t.id, label: t.reference })} />
            <SearchableSelect label="Vehicle (optional)" value={vehicle} onChange={setVehicle} endpoint="/api/v1/vehicles/"
              mapItem={(v: any) => ({ value: v.id, label: `${v.name} (${v.plate_number})` })} />
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">—</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Service provider" value={serviceProvider} onChange={(e) => setServiceProvider(e.target.value)}>
            <option value="">—</option>
            {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </div>
        <TextArea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} />
        <div className="grid grid-cols-3 gap-3">
          <Field
            label="Amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(maskAmountInput(e.target.value, currency))}
            required
          />
          <Select label="Currency" value={currency} onChange={(e) => {
            const next = e.target.value;
            setCurrency(next);
            if (amount) setAmount(maskAmountInput(amount, next));
          }}>
            <option value="TZS">TZS</option><option value="USD">USD</option><option value="ZMW">ZMW</option>
          </Select>
          <Select label="Priority" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option value="normal">Normal</option><option value="urgent">Urgent</option>
          </Select>
        </div>
        <Select label="Preferred payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="cash">Cash</option><option value="bank">Bank</option><option value="cheque">Cheque</option><option value="mobile">Mobile</option>
        </Select>
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>Save changes</Button>
        </div>
      </form>
    </Modal>
  );
}
