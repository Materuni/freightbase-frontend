"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { ClientForm } from "./ClientForm";
import type { Client, ClientFormValues } from "./types";
import { emptyClientForm } from "./types";
import { clientToForm, formToPayload, validateClientForm } from "./serviceType";
import { formatClientName } from "@/lib/textFormatting";

function parseApiError(err: unknown): Record<string, string> | string {
  const d = (err as { response?: { data?: unknown } }).response?.data;
  if (d && typeof d === "object") {
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
      fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
    }
    if (Object.keys(fieldErrors).length) return fieldErrors;
  }
  return "Couldn't save this client.";
}

export function EditClientModal({
  open,
  onClose,
  client,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  client: Client | null;
  onDone: (updated: Client) => void;
}) {
  const [values, setValues] = useState<ClientFormValues>(emptyClientForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !client) return;
    setValues(clientToForm(client));
    setErrors({});
    setBanner(null);
  }, [open, client]);

  async function submit() {
    if (!client) return;
    const nextErrors = validateClientForm(values);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setErrors({});
    setBanner(null);
    try {
      const { data } = await api.patch(`/api/v1/clients/${client.id}/`, formToPayload(values, { includeStatus: true }));
      onDone(data);
      onClose();
    } catch (err) {
      const parsed = parseApiError(err);
      if (typeof parsed === "string") setBanner(parsed);
      else {
        setErrors(parsed);
        setBanner("Couldn't save this client — check the highlighted fields.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit client"
      subtitle={client ? `Update contact and billing details for ${formatClientName(client.name) || client.name}.` : undefined} size="lg">
      {banner && <p className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{banner}</p>}
      <ClientForm
        values={values}
        onChange={setValues}
        errors={errors}
        showStatus
        saving={saving}
        submitLabel="Save changes"
        onSubmit={submit}
        onCancel={onClose}
      />
    </Modal>
  );
}
