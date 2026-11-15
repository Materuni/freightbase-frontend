"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { Button, Field, TextArea, Select, Card } from "@/components/primitives";
import { DatePicker } from "@/components/form/DatePicker";
import { ClearanceTypePicker } from "@/components/clearance/ClearanceTypePicker";
import { SearchableSelect } from "@/components/SearchableSelect";
import { DocumentUploadCard } from "@/components/DocumentUploadCard";
import { formatClientName } from "@/lib/textFormatting";

interface Client { id: string; name: string; service_type: string }

const PRIORITIES = [
  { value: "standard", label: "Standard" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export function CreateClearanceFileForm() {
  const router = useRouter();

  const [clients, setClients] = useState<Client[]>([]);
  const [clientsLoading, setClientsLoading] = useState(true);

  const [client, setClient] = useState("");
  const [description, setDescription] = useState("");
  const [blNumber, setBlNumber] = useState("");
  const [otherReference, setOtherReference] = useState("");
  const [subClient, setSubClient] = useState("");
  const [clientInvoiceNumber, setClientInvoiceNumber] = useState("");
  const [containerOrChasis, setContainerOrChasis] = useState("");
  const [fileType, setFileType] = useState("");
  const [subType, setSubType] = useState("");
  const [eta, setEta] = useState("");
  const [vesselArrived, setVesselArrived] = useState("");
  const [priority, setPriority] = useState("standard");
  const [files, setFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; file_ref: string } | null>(null);
  const [failedFiles, setFailedFiles] = useState<File[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  useEffect(() => {
    setClientsLoading(true);
    fetchAllListItems<Client>("/api/v1/clients/")
      .then((rows) => setClients(rows.filter((c) => c.service_type === "clearance" || c.service_type === "both")))
      .catch(() => setClients([]))
      .finally(() => setClientsLoading(false));
  }, []);

  const clientOptions = useMemo(
    () => clients.map((c) => ({
      value: c.id,
      label: formatClientName(c.name) || c.name,
      meta: { rawLabel: c.name },
    })),
    [clients],
  );

  function validate() {
    const e: Record<string, string> = {};
    if (!client) e.client = "Client is required.";
    if (!description.trim()) e.description = "Describe the goods being cleared.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function uploadCreationDocs(fileId: string, toUpload: File[]) {
    const failed: File[] = [];
    for (const file of toUpload) {
      const fd = new FormData();
      fd.append("clearance_file", fileId);
      fd.append("file", file);
      fd.append("original_filename", file.name);
      try {
        await api.post("/api/v1/clearance-file-creation-documents/", fd);
      } catch {
        failed.push(file);
      }
    }
    return failed;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setBanner(null);
    try {
      const payload: Record<string, unknown> = {
        client,
        description: description.trim(),
        bl_number: blNumber || "",
        other_reference: otherReference || "",
        sub_client: subClient || "",
        client_invoice_number: clientInvoiceNumber || "",
        container_or_chasis: containerOrChasis || "",
        file_type: fileType || null,
        clearance_sub_type: subType || null,
        eta: eta || null,
        vessel_arrived_on: vesselArrived || null,
        priority,
      };
      const { data } = await api.post("/api/v1/clearance-files/", payload);
      setCreated({ id: data.id, file_ref: data.file_ref });

      if (files.length > 0) {
        setUploadingDocs(true);
        const failed = await uploadCreationDocs(data.id, files);
        setUploadingDocs(false);
        if (failed.length > 0) {
          setFailedFiles(failed);
          setBanner(`${failed.length} of ${files.length} document(s) could not be uploaded — you may not have permission until the file is assigned.`);
          setSaving(false);
          return;
        }
      }
      router.push(`/clearance/${data.id}`);
    } catch (err: any) {
      const d = err.response?.data;
      if (d && typeof d === "object") {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(d)) {
          fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        }
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        setBanner("Couldn't create the file — check the highlighted fields.");
      } else {
        setBanner("Couldn't create the clearance file. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function retryFailedUploads() {
    if (!created || failedFiles.length === 0) return;
    setUploadingDocs(true);
    const stillFailed = await uploadCreationDocs(created.id, failedFiles);
    setUploadingDocs(false);
    setFailedFiles(stillFailed);
    setBanner(stillFailed.length > 0
      ? `Still couldn't upload ${stillFailed.length} document(s).`
      : "All documents uploaded.");
  }

  if (created) {
    return (
      <Card className="w-full p-6">
        <p className="rounded-lg bg-success-50 px-3 py-2 text-sm font-medium text-success-700">
          File {created.file_ref} created.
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
          <Button type="button" onClick={() => router.push(`/clearance/${created.id}`)}>
            {failedFiles.length > 0 ? "Continue to file" : "View file"}
          </Button>
        </div>
      </Card>
    );
  }

  // Comma-separated, as the team writes them; the count confirms nothing was run together.
  const containerCount = containerOrChasis.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).length;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Card className="w-full overflow-hidden">
      <div className="border-b border-ink-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-ink-900">New clearance file</h2>
        <p className="text-sm text-ink-500">Only the client and the goods are required; the rest can be added later from the file.</p>
      </div>

      <form onSubmit={submit} className="space-y-6 p-6">
        {/* Thosmamis' order and two-column layout. */}
        <SearchableSelect
          label="Client *"
          value={client}
          onChange={setClient}
          options={clientOptions}
          loadingOptions={clientsLoading}
          formatLabel={formatClientName}
          placeholder="Search and select the client"
          emptyHint="No clearance clients found"
          error={errors.client}
        />

        <TextArea
          label="Goods description *"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) setErrors((p) => { const { description: _d, ...rest } = p; return rest; });
          }}
          rows={3}
          placeholder="What is being cleared, e.g. 2 × 40ft containers of solar panels"
          error={errors.description}
          required
        />

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <Field label="BL number" value={blNumber} onChange={(e) => setBlNumber(e.target.value)} placeholder="e.g. MEDU1234567" />
          <Field label="Other reference" value={otherReference} onChange={(e) => setOtherReference(e.target.value)} placeholder="Any other number the client uses" />
          <Field label="Sub client" value={subClient} onChange={(e) => setSubClient(e.target.value)} placeholder="The client's own customer" />
          <Field label="Client invoice number" value={clientInvoiceNumber} onChange={(e) => setClientInvoiceNumber(e.target.value)} placeholder="e.g. INV-00421" />
        </div>

        {/* Full width: a file can carry 30–40 chassis numbers. */}
        <TextArea
          label="Containers / chassis"
          value={containerOrChasis}
          onChange={(e) => setContainerOrChasis(e.target.value)}
          rows={4}
          placeholder="Separate with commas, e.g. MSCU1234567, TCLU7654321 or chassis JTDBR32E720123456, JN1AZ4EH3BM012345"
          hint={containerCount > 1 ? `${containerCount} numbers` : undefined}
        />

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          <ClearanceTypePicker
            fileType={fileType}
            subType={subType}
            onChange={(next) => { setFileType(next.fileType); setSubType(next.subType); }}
            error={errors.file_type || errors.clearance_sub_type}
          />
          <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
          <DatePicker id="cf_eta" label="ETA" value={eta} onValueChange={setEta} placeholder="Expected arrival" />
          <DatePicker id="cf_arrived" label="Vessel arrived on" value={vesselArrived} onValueChange={setVesselArrived}
            maxDate={today} placeholder="Leave empty until it arrives" />
        </div>

        <DocumentUploadCard files={files} onChange={setFiles} />

        {banner && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}

        <div className="flex justify-end gap-3 border-t border-ink-100 pt-6">
          <Link href="/clearance"><Button type="button" variant="ghost">Cancel</Button></Link>
          <Button type="submit" loading={saving}>Create file</Button>
        </div>
      </form>
    </Card>
  );
}
