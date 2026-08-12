"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useList } from "@/lib/useList";
import { Button, Field, TextArea, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { IconCash, IconBuilding, IconFile, IconTruck } from "@/components/icons";

interface Lookup { id: string; name: string }

const REQUEST_TYPES = [
  { value: "office", label: "Office", hint: "Fuel, supplies, general expenses.", icon: IconBuilding },
  { value: "clearance", label: "Clearance file", hint: "Linked to a customs file.", icon: IconFile },
  { value: "transportation", label: "Transportation", hint: "Linked to a trip.", icon: IconTruck },
] as const;
type RequestType = (typeof REQUEST_TYPES)[number]["value"];

const CURRENCIES = [
  { value: "TZS", label: "Tanzanian Shilling (TZS)" },
  { value: "USD", label: "US Dollar (USD)" },
  { value: "ZMW", label: "Zambian Kwacha (ZMW)" },
];

/**
 * Create-request form — rebuilt against Thosmamis's `CreateRequest.tsx` as
 * the reference (request-type selection driving which linked record you
 * pick, amount/currency, priority, payment method, documents) but wired to
 * what Freightbase's backend actually models, which differs in a few real
 * ways worth calling out:
 *  - Thosmamis has one `request_type` enum field; Freightbase's `CashRequest`
 *    has four independent booleans (`is_office_request`/`is_file_request`/
 *    `is_transportation_request`/`is_iou_request` — see apps/cash/models/
 *    request.py's own comment: "a request can reference [a trip] and still
 *    not be about it"). This form still asks for one primary type (clearer
 *    UX, matches how the type is actually used) and keeps IOU as a separate
 *    toggle, which is a closer match to the backend's real data model than
 *    Thosmamis's own UI is.
 *  - Freightbase links a trip directly via a `vehicle` FK on the request
 *    itself, not a separate "truck assignment" record — so there's one
 *    optional vehicle picker under Transportation, not a
 *    trip-then-assignment two-step.
 *  - No `shipping_line`/`container_size`/`is_container_deposit` or
 *    `expense_incurred_at` fields exist on the backend yet, so those
 *    Thosmamis-only fields aren't offered here — adding them would be a
 *    backend change, out of scope for this pass.
 *  - No `currency` field existed on the previous version of this form at
 *    all (every request silently defaulted to TZS) — added here since the
 *    backend supports TZS/USD/ZMW per request.
 */
export function CreateRequestModal({
  open, onClose, onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const router = useRouter();
  const { items: categories } = useList<Lookup>("/api/v1/cash-categories/");
  const { items: providers } = useList<Lookup>("/api/v1/cash-service-providers/");

  const [type, setType] = useState<RequestType>("office");
  const [isIou, setIsIou] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [serviceProvider, setServiceProvider] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [amount, setAmount] = useState("");
  const [urgency, setUrgency] = useState("normal");
  const [method, setMethod] = useState("cash");
  const [clearanceFile, setClearanceFile] = useState("");
  const [trip, setTrip] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; request_number: string } | null>(null);
  const [failedFiles, setFailedFiles] = useState<File[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  useEffect(() => {
    if (open) {
      setType("office"); setIsIou(false); setDescription(""); setCategory(""); setServiceProvider("");
      setCurrency("TZS"); setAmount(""); setUrgency("normal"); setMethod("cash");
      setClearanceFile(""); setTrip(""); setVehicle(""); setFiles([]);
      setErrors({}); setBanner(null); setCreated(null); setFailedFiles([]);
    }
  }, [open]);

  function selectType(next: RequestType) {
    setType(next);
    setClearanceFile(""); setTrip(""); setVehicle("");
    setErrors((prev) => { const { clearance_file, trip: _t, ...rest } = prev; return rest; });
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!description.trim()) e.description = "Description is required.";
    const amt = Number(amount);
    if (!amount || Number.isNaN(amt) || amt <= 0) e.amount = "Enter a valid amount.";
    if (type === "clearance" && !clearanceFile) e.clearance_file = "Select a clearance file.";
    if (type === "transportation" && !trip) e.trip = "Select a trip.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function uploadDocs(requestId: string, toUpload: File[]) {
    const failed: File[] = [];
    for (const file of toUpload) {
      const fd = new FormData();
      fd.append("app_label", "cash"); fd.append("model_name", "cashrequest"); fd.append("object_id", requestId);
      fd.append("document_type", "other"); fd.append("file", file);
      try { await api.post("/api/v1/documents/", fd); } catch { failed.push(file); }
    }
    return failed;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true); setBanner(null);
    try {
      const payload: Record<string, unknown> = {
        description, amount_requested: amount, currency, urgency,
        preferred_payment_method: method,
        category: category || null,
        service_provider: serviceProvider || null,
        is_office_request: type === "office",
        is_file_request: type === "clearance",
        is_transportation_request: type === "transportation",
        is_iou_request: isIou,
      };
      if (type === "clearance") payload.clearance_file = clearanceFile;
      if (type === "transportation") {
        payload.trip = trip;
        if (vehicle) payload.vehicle = vehicle;
      }
      const { data } = await api.post("/api/v1/cash-requests/", payload);
      setCreated({ id: data.id, request_number: data.request_number });

      if (files.length > 0) {
        setUploadingDocs(true);
        const failed = await uploadDocs(data.id, files);
        setUploadingDocs(false);
        if (failed.length > 0) {
          setFailedFiles(failed);
          setBanner(`Request ${data.request_number} created, but ${failed.length} of ${files.length} document(s) failed to upload.`);
          setSaving(false);
          return; // stay open so the user can retry or leave from here
        }
      }
      onDone();
      onClose();
      router.push(`/cash/${data.id}`);
    } catch (err: any) {
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(d)) fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        setBanner("Couldn't create the request — check the highlighted fields.");
      } else {
        setBanner("Couldn't create the request. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function retryFailedUploads() {
    if (!created) return;
    setUploadingDocs(true);
    const stillFailed = await uploadDocs(created.id, failedFiles);
    setUploadingDocs(false);
    setFailedFiles(stillFailed);
    setBanner(stillFailed.length > 0
      ? `Still couldn't upload ${stillFailed.length} document(s).`
      : `All documents uploaded to ${created.request_number}.`);
  }

  function finish() {
    onDone();
    onClose();
    if (created) router.push(`/cash/${created.id}`);
  }

  return (
    <Modal open={open} onClose={onClose} title="New cash request" icon={<IconCash className="h-4 w-4" />} size="lg">
      {created ? (
        <div className="space-y-4">
          <p className="rounded-lg bg-success-50 px-3 py-2 text-sm font-medium text-success-700">
            Request {created.request_number} created.
          </p>
          {banner && <p className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">{banner}</p>}
          {failedFiles.length > 0 && (
            <ul className="space-y-1">
              {failedFiles.map((f, i) => (
                <li key={i} className="truncate rounded-lg bg-ink-50 px-3 py-1.5 text-xs text-ink-600">{f.name}</li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            {failedFiles.length > 0 && (
              <Button type="button" variant="ghost" loading={uploadingDocs} onClick={retryFailedUploads}>Retry upload</Button>
            )}
            <Button type="button" onClick={finish}>{failedFiles.length > 0 ? "Continue to request" : "Done"}</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-600">What is this for? *</span>
            <div className="grid grid-cols-3 gap-2">
              {REQUEST_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => selectType(t.value)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-center transition ${
                    type === t.value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 bg-white text-ink-600 hover:border-brand-300"
                  }`}
                >
                  <t.icon className="h-5 w-5" />
                  <span className="text-xs font-semibold">{t.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-400">{REQUEST_TYPES.find((t) => t.value === type)?.hint}</p>
          </div>

          {type === "clearance" && (
            <SearchableSelect
              label="Clearance file *"
              placeholder="Search by file number, BL, client…"
              value={clearanceFile}
              onChange={setClearanceFile}
              endpoint="/api/v1/clearance-files/"
              mapItem={(f: any) => ({
                value: f.id,
                label: `${f.file_number}${f.client_name ? ` — ${f.client_name}` : ""}`,
                description: [f.bl_number && `BL ${f.bl_number}`, f.origin && f.destination ? `${f.origin} → ${f.destination}` : null]
                  .filter(Boolean).join(" · "),
              })}
              error={errors.clearance_file}
            />
          )}

          {type === "transportation" && (
            <div className="space-y-4">
              <SearchableSelect
                label="Trip *"
                placeholder="Search by reference, origin, destination…"
                value={trip}
                onChange={setTrip}
                endpoint="/api/v1/trips/"
                mapItem={(t: any) => ({
                  value: t.id,
                  label: `${t.reference}${t.client_name ? ` — ${t.client_name}` : ""}`,
                  description: [t.origin && t.destination ? `${t.origin} → ${t.destination}` : null, t.trip_status]
                    .filter(Boolean).join(" · "),
                })}
                error={errors.trip}
              />
              <SearchableSelect
                label="Vehicle (optional)"
                placeholder="Search by name or plate number…"
                value={vehicle}
                onChange={setVehicle}
                endpoint="/api/v1/vehicles/"
                mapItem={(v: any) => ({ value: v.id, label: `${v.name} (${v.plate_number})`, description: v.vehicle_type })}
                hint="Only if this cost applies to a specific truck."
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <input type="checkbox" id="is_iou" checked={isIou} onChange={(e) => setIsIou(e.target.checked)}
              className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500/30" />
            <label htmlFor="is_iou" className="text-sm text-ink-700">This is an IOU / advance to be reconciled later</label>
          </div>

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

          <TextArea label="Description *" value={description} onChange={(e) => setDescription(e.target.value)}
            rows={3} error={errors.description} placeholder="Describe the purpose of this cash request…" />

          <div className="grid grid-cols-3 gap-3">
            <Field label="Amount *" type="number" step="0.01" min="0" value={amount}
              onChange={(e) => setAmount(e.target.value)} error={errors.amount} />
            <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.value}</option>)}
            </Select>
            <Select label="Priority" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
              <option value="normal">Normal</option>
              <option value="urgent">Urgent</option>
            </Select>
          </div>

          <Select label="Preferred payment method" hint="How you expect to receive funds — finance can change this when paying."
            value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="cheque">Cheque</option>
            <option value="mobile">Mobile money</option>
          </Select>

          <div className="border-t border-ink-100 pt-5">
            <span className="mb-1.5 block text-sm font-medium text-ink-600">Attach documents (optional)</span>
            <p className="mb-2 text-xs text-ink-400">Invoices, receipts, or supporting documents — attached once the request is created.</p>
            <input
              type="file"
              multiple
              onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files ?? [])])}
              className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700"
            />
            {files.length > 0 && (
              <ul className="mt-2 space-y-1">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-1.5 text-xs text-ink-600">
                    <span className="truncate">{f.name}</span>
                    <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="ml-2 shrink-0 text-ink-400 hover:text-error-600">✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {banner && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}

          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving || uploadingDocs}>Submit request</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
