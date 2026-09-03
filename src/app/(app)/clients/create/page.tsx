"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Card } from "@/components/primitives";
import { IconUsers } from "@/components/icons";
import { ClientForm } from "@/components/clients/ClientForm";
import { emptyClientForm, type ClientFormValues } from "@/components/clients/types";
import { formToPayload, validateClientForm } from "@/components/clients/serviceType";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";

function parseApiError(err: unknown): Record<string, string> | string {
  const d = (err as { response?: { data?: unknown } }).response?.data;
  if (d && typeof d === "object") {
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
      fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
    }
    if (Object.keys(fieldErrors).length) return fieldErrors;
  }
  return "Couldn't create this client.";
}

export default function CreateClientPage() {
  const router = useRouter();
  const [values, setValues] = useState<ClientFormValues>(emptyClientForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(emptyClientForm);
  const confirmDiscard = useUnsavedChanges(dirty && !saving);

  async function submit() {
    const nextErrors = validateClientForm(values);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setErrors({});
    setBanner(null);
    try {
      const { data } = await api.post("/api/v1/clients/", formToPayload(values, { includeStatus: false }));
      router.push(`/clients/${data.id}`);
    } catch (err) {
      const parsed = parseApiError(err);
      if (typeof parsed === "string") setBanner(parsed);
      else {
        setErrors(parsed);
        setBanner("Couldn't create this client — check the highlighted fields.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconUsers /></span>
            Create client
          </h1>
          <p className="text-sm text-ink-500">Add a business you clear or transport for</p>
        </div>
        <Link href="/clients" onClick={(event) => { if (!confirmDiscard()) event.preventDefault(); }} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to clients
        </Link>
      </div>

      <Card className="w-full p-6">
        {banner && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}
        <ClientForm
          values={values}
          onChange={setValues}
          errors={errors}
          saving={saving}
          submitLabel="Create client"
          onSubmit={submit}
          onCancel={() => { if (confirmDiscard()) router.push("/clients"); }}
        />
      </Card>
    </div>
  );
}
