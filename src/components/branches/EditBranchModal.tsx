"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Modal } from "@/components/Modal";
import { Button, Field, Select } from "@/components/primitives";
import { parseApiError, type Branch } from "@/components/branches/types";

const FORM_FIELDS = [
  { name: "name", label: "Branch name", required: true, placeholder: "e.g. Dar es Salaam HQ" },
  { name: "branch_code", label: "Branch code", required: true, placeholder: "Short code, e.g. DSM" },
  { name: "country", label: "Country", type: "select" as const, options: [
    { value: "TZ", label: "Tanzania" }, { value: "ZM", label: "Zambia" },
  ]},
  { name: "physical_address", label: "Physical address", placeholder: "Street, city" },
  { name: "email", label: "Email", placeholder: "branch@company.com" },
  { name: "phone", label: "Phone", placeholder: "+255 712 345 678" },
];

export function EditBranchModal({
  open,
  onClose,
  branch,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  branch: Branch | null;
  onDone: () => void;
}) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!branch;

  useEffect(() => {
    if (!open) return;
    if (branch) {
      setForm({
        name: branch.name,
        branch_code: branch.branch_code,
        country: branch.country || "TZ",
        physical_address: branch.physical_address || "",
        email: branch.email || "",
        phone: branch.phone || "",
      });
    } else {
      setForm({ country: "TZ" });
    }
    setError(null);
  }, [open, branch]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (isEdit) {
        await api.patch(`/api/v1/branches/${branch!.id}/`, form);
      } else {
        await api.post("/api/v1/branches/", form);
      }
      onDone();
      onClose();
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit branch" : "New branch"}
      subtitle={isEdit ? "Update this branch’s details. Balances are not changed here." : "Add a cash-holding branch. Staff are assigned to it from Team → Users."}>
      <form onSubmit={submit} className="space-y-4">
        {FORM_FIELDS.map((f) =>
          f.type === "select" ? (
            <Select key={f.name} label={f.label} required={f.required} value={form[f.name] ?? ""}
              onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}>
              {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ) : (
            <Field key={f.name} label={f.label} required={f.required} placeholder={f.placeholder} value={form[f.name] ?? ""}
              onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))} />
          ),
        )}
        {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-ink-100 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{isEdit ? "Save changes" : "Create branch"}</Button>
        </div>
      </form>
    </Modal>
  );
}
