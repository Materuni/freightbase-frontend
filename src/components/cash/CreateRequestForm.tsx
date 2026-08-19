"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useList } from "@/lib/useList";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import {
  formatAmountForDisplay,
  parseAmountFromDisplay,
  getAmountPlaceholder,
  validateFormattedAmount,
  formatAmountForAPI,
} from "@/lib/amountFormatting";
import { Button, Field, TextArea, Select, Card } from "@/components/primitives";
import { SearchableSelect } from "@/components/SearchableSelect";
import { DocumentUploadCard } from "@/components/DocumentUploadCard";

interface Lookup { id: string; name: string }

const REQUEST_TYPES = [
  { value: "office", label: "Office request" },
  { value: "clearance", label: "Clearance request" },
  { value: "transportation", label: "Transportation request" },
] as const;
type RequestType = (typeof REQUEST_TYPES)[number]["value"] | "";

const CURRENCIES = [
  { value: "TZS", label: "Tanzanian Shilling (TZS)" },
  { value: "USD", label: "US Dollar (USD)" },
  { value: "ZMW", label: "Zambian Kwacha (ZMW)" },
];

/** Full-page create form — field order matches Thosmamis CreateRequest.tsx. */
export function CreateRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillType = searchParams.get("type");
  const prefillFile = searchParams.get("clearance_file") ?? "";
  const { items: providers } = useList<Lookup>("/api/v1/cash-service-providers/");

  const [categories, setCategories] = useState<Lookup[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [shippingLines, setShippingLines] = useState<Lookup[]>([]);

  const [type, setType] = useState<RequestType>(() => (
    prefillType === "office" || prefillType === "clearance" || prefillType === "transportation"
      ? prefillType
      : ""
  ));
  const [isIou, setIsIou] = useState(false);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [serviceProvider, setServiceProvider] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [displayAmount, setDisplayAmount] = useState("");
  const [amount, setAmount] = useState("");
  const [urgency, setUrgency] = useState("normal");
  const [method, setMethod] = useState("cash");
  const [clearanceFile, setClearanceFile] = useState(prefillFile);
  const [prefillFileLabel, setPrefillFileLabel] = useState("");
  const skipTypeReset = useRef(true);
  const [trip, setTrip] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [isContainerDeposit, setIsContainerDeposit] = useState(false);
  const [shippingLine, setShippingLine] = useState("");
  const [containerSize, setContainerSize] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; request_number: string } | null>(null);
  const [failedFiles, setFailedFiles] = useState<File[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  useEffect(() => {
    setCategoriesLoading(true);
    fetchAllListItems<Lookup>("/api/v1/cash-categories/")
      .then(setCategories)
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, []);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories],
  );

  useEffect(() => {
    if (!prefillFile) return;
    api.get(`/api/v1/clearance-files/${prefillFile}/`)
      .then((r) => setPrefillFileLabel(r.data.file_number || prefillFile))
      .catch(() => setPrefillFileLabel(prefillFile));
  }, [prefillFile]);

  useEffect(() => {
    if (skipTypeReset.current) {
      skipTypeReset.current = false;
      return;
    }
    setClearanceFile("");
    setPrefillFileLabel("");
    setTrip("");
    setVehicle("");
    setIsContainerDeposit(false);
    setShippingLine("");
    setContainerSize("");
    setErrors((prev) => {
      const { request_type, clearance_file, trip: _t, shipping_line, ...rest } = prev;
      return rest;
    });
  }, [type]);

  useEffect(() => {
    if (!isContainerDeposit) {
      setShippingLines([]);
      return;
    }
    fetchAllListItems<Lookup>("/api/v1/shipping-lines/")
      .then(setShippingLines)
      .catch(() => setShippingLines([]));
  }, [isContainerDeposit]);

  function handleAmountChange(raw: string) {
    const clean = parseAmountFromDisplay(raw);
    setAmount(clean);
    setDisplayAmount(formatAmountForDisplay(clean, currency));
    if (errors.amount) setErrors((prev) => { const { amount: _a, ...rest } = prev; return rest; });
  }

  function handleCurrencyChange(next: string) {
    setCurrency(next);
    if (amount) setDisplayAmount(formatAmountForDisplay(amount, next));
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!type) e.request_type = "Select a request type.";
    if (!category) e.category = "Category is required.";
    if (!description.trim()) e.description = "Description is required.";
    const amountValidation = validateFormattedAmount(displayAmount, currency);
    if (!amountValidation.isValid) e.amount = amountValidation.error ?? "Enter a valid amount.";
    if (type === "clearance" && !clearanceFile) e.clearance_file = "Select a clearance file.";
    if (type === "clearance" && isContainerDeposit && !shippingLine) {
      e.shipping_line = "Select a shipping line for the container deposit.";
    }
    if (type === "transportation" && !trip) e.trip = "Select a trip.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function uploadDocs(requestId: string, toUpload: File[]) {
    const failed: File[] = [];
    for (const file of toUpload) {
      const fd = new FormData();
      fd.append("app_label", "cash");
      fd.append("model_name", "cashrequest");
      fd.append("object_id", requestId);
      fd.append("document_type", "other");
      fd.append("file", file);
      try { await api.post("/api/v1/documents/", fd); } catch { failed.push(file); }
    }
    return failed;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    const amountRequested = formatAmountForAPI(displayAmount);
    setSaving(true);
    setBanner(null);
    try {
      const payload: Record<string, unknown> = {
        description,
        amount_requested: amountRequested,
        currency,
        urgency,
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

      if (type === "clearance" && isContainerDeposit && shippingLine) {
        await api.post("/api/v1/container-deposits/", {
          cash_request: data.id,
          shipping_line: shippingLine,
          container_size: containerSize || null,
          amount: amountRequested,
        }).catch(() => {
          setBanner(`Request ${data.request_number} created, but the container deposit record could not be linked.`);
        });
      }

      setCreated({ id: data.id, request_number: data.request_number });

      if (files.length > 0) {
        setUploadingDocs(true);
        const failed = await uploadDocs(data.id, files);
        setUploadingDocs(false);
        if (failed.length > 0) {
          setFailedFiles(failed);
          setBanner(`Request ${data.request_number} created, but ${failed.length} of ${files.length} document(s) failed to upload.`);
          setSaving(false);
          return;
        }
      }
      router.push(`/cash/${data.id}`);
    } catch (err: any) {
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(d)) {
          fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        }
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

  if (created) {
    return (
      <Card className="w-full p-6">
        <p className="rounded-lg bg-success-50 px-3 py-2 text-sm font-medium text-success-700">
          Request {created.request_number} created.
        </p>
        {banner && <p className="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">{banner}</p>}
        {failedFiles.length > 0 && (
          <ul className="mt-3 space-y-1">
            {failedFiles.map((f, i) => (
              <li key={i} className="truncate rounded-lg bg-ink-50 px-3 py-1.5 text-xs text-ink-600">{f.name}</li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex justify-end gap-3 border-t border-ink-100 pt-4">
          {failedFiles.length > 0 && (
            <Button type="button" variant="ghost" loading={uploadingDocs} onClick={retryFailedUploads}>Retry upload</Button>
          )}
          <Button type="button" onClick={() => router.push(`/cash/${created.id}`)}>
            {failedFiles.length > 0 ? "Continue to request" : "View request"}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="w-full overflow-hidden">
      <div className="border-b border-ink-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-ink-900">Request information</h2>
        <p className="text-sm text-ink-500">Fill in the details for your cash request</p>
      </div>

      <form onSubmit={submit} className="space-y-6 p-6">
        <Select
          label="Request type *"
          value={type}
          onChange={(e) => setType(e.target.value as RequestType)}
          error={errors.request_type}
        >
          <option value="">Select request type…</option>
          {REQUEST_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>

        <SearchableSelect
          label="Category *"
          placeholder="Search and select a category…"
          value={category}
          onChange={setCategory}
          options={categoryOptions}
          loadingOptions={categoriesLoading}
          emptyHint="No categories match your search."
          error={errors.category}
        />

        {type === "clearance" && (
          <div className="space-y-6 border-t border-ink-100 pt-6">
            <div>
              <h3 className="text-base font-semibold text-ink-900">Clearance details</h3>
              <p className="text-sm text-ink-500">Link this request to a clearance file. Optionally mark as container deposit.</p>
            </div>
            <SearchableSelect
              label="Clearance file *"
              placeholder="Type to search file number…"
              value={clearanceFile}
              onChange={(v, opt) => {
                setClearanceFile(v);
                setPrefillFileLabel(opt?.label ?? "");
              }}
              endpoint="/api/v1/clearance-files/"
              minSearchLength={1}
              emptyHint="Type a file number, BL, or client name to search…"
              mapItem={(f: { id: string; file_number: string; client_name?: string; bl_number?: string }) => ({
                value: f.id,
                label: f.file_number,
                description: [f.client_name, f.bl_number && `BL ${f.bl_number}`].filter(Boolean).join(" · "),
              })}
              initialOption={clearanceFile ? { value: clearanceFile, label: prefillFileLabel || "Selected file" } : null}
              error={errors.clearance_file}
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="container_deposit"
                checked={isContainerDeposit}
                onChange={(e) => setIsContainerDeposit(e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-brand-600"
              />
              <label htmlFor="container_deposit" className="text-sm text-ink-700">
                Refundable container deposit request
              </label>
            </div>
            {isContainerDeposit && (
              <div className="grid grid-cols-1 gap-6 border-l-2 border-ink-100 pl-4 md:grid-cols-2">
                <Select label="Shipping line *" value={shippingLine} onChange={(e) => setShippingLine(e.target.value)} error={errors.shipping_line}>
                  <option value="">Select…</option>
                  {shippingLines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select>
                <Field label="Container size (ft)" type="number" value={containerSize} onChange={(e) => setContainerSize(e.target.value)} placeholder="20 or 40" />
              </div>
            )}
          </div>
        )}

        {type === "transportation" && (
          <div className="space-y-6 border-t border-ink-100 pt-6">
            <div>
              <h3 className="text-base font-semibold text-ink-900">Transportation details</h3>
              <p className="text-sm text-ink-500">Link this request to a trip. Select a truck only if the cost applies to a specific assignment.</p>
            </div>
            <SearchableSelect
              label="Trip *"
              placeholder="Type to search trip reference…"
              value={trip}
              onChange={(v) => { setTrip(v); setVehicle(""); }}
              endpoint="/api/v1/trips/"
              minSearchLength={1}
              emptyHint="Type a trip reference, origin, or destination to search…"
              mapItem={(t: any) => ({
                value: t.id,
                label: t.reference,
                description: [t.client_name, t.origin && t.destination ? `${t.origin} → ${t.destination}` : null, t.trip_status]
                  .filter(Boolean).join(" · "),
              })}
              error={errors.trip}
            />
            <SearchableSelect
              label="Truck (optional)"
              placeholder={trip ? "Select a truck on this trip…" : "Select a trip first"}
              value={vehicle}
              onChange={setVehicle}
              disabled={!trip}
              endpoint="/api/v1/truck-assignments/"
              params={{ trip }}
              emptyHint={trip ? "No trucks assigned to this trip." : "Select a trip first."}
              mapItem={(a: any) => ({
                value: a.vehicle,
                label: a.vehicle_name ?? "Truck",
                description: a.driver_name ? `Driver: ${a.driver_name}` : undefined,
              })}
              hint="Only trucks assigned to the selected trip."
            />
          </div>
        )}

        <TextArea
          label="Description *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          error={errors.description}
          placeholder="Describe the purpose of this cash request…"
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field
            label="Amount requested *"
            type="text"
            inputMode="decimal"
            value={displayAmount}
            onChange={(e) => handleAmountChange(e.target.value)}
            placeholder={getAmountPlaceholder(currency)}
            error={errors.amount}
          />
          <Select label="Currency *" value={currency} onChange={(e) => handleCurrencyChange(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>

        <Select label="Priority" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
          <option value="normal">Normal</option>
          <option value="urgent">Urgent</option>
        </Select>

        <Select
          label="Preferred payment method"
          hint="How you expect to receive funds — finance can change this when paying."
          value={method}
          onChange={(e) => setMethod(e.target.value)}
        >
          <option value="cash">Cash</option>
          <option value="bank">Bank transfer</option>
          <option value="cheque">Cheque</option>
          <option value="mobile">Mobile money</option>
        </Select>

        <Select label="Service provider (optional)" value={serviceProvider} onChange={(e) => setServiceProvider(e.target.value)}>
          <option value="">—</option>
          {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_iou"
            checked={isIou}
            onChange={(e) => setIsIou(e.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500/30"
          />
          <label htmlFor="is_iou" className="text-sm text-ink-700">
            IOU request (advance to be reconciled later)
          </label>
        </div>

        <DocumentUploadCard files={files} onChange={setFiles} />

        {banner && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-6">
          <Link href="/cash">
            <Button type="button" variant="ghost">Cancel</Button>
          </Link>
          <Button type="submit" loading={saving || uploadingDocs}>Create request</Button>
        </div>
      </form>
    </Card>
  );
}
