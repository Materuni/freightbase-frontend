"use client";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useList } from "@/lib/useList";
import { Button, Card, Badge, Field, Select } from "@/components/primitives";
import { Modal } from "@/components/Modal";

export interface Column {
  key: string;
  label: string;
  badge?: boolean;
  money?: boolean;
  render?: (row: any) => any;
}

export interface FormField {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "select";
  required?: boolean;
  options?: { value: string; label: string }[];
  optionsFrom?: { endpoint: string; labelKey: string };
}

export interface RowAction {
  label: string;
  path: (row: any) => string;
  fields: FormField[];
  show?: (row: any) => boolean;
}

export function ResourcePage({
  title, subtitle, endpoint, columns, formFields, rowAction,
}: {
  title: string; subtitle: string; endpoint: string;
  columns: Column[]; formFields: FormField[]; rowAction?: RowAction;
}) {
  const [actionRow, setActionRow] = useState<any | null>(null);
  const [actionForm, setActionForm] = useState<Record<string, any>>({});
  const [actionSaving, setActionSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function submitAction(e: React.FormEvent) {
    e.preventDefault(); setActionSaving(true); setActionError(null);
    try {
      await api.post(rowAction!.path(actionRow), actionForm);
      setActionRow(null); setActionForm({}); reload();
    } catch (err: any) {
      const d = err.response?.data;
      setActionError(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Action failed");
    } finally { setActionSaving(false); }
  }
  const { items, loading, error, reload } = useList(endpoint);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.post(endpoint, form);
      setOpen(false);
      setForm({});
      reload();
    } catch (err: any) {
      const d = err.response?.data;
      setFormError(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
          <p className="text-sm text-ink-500">{subtitle}</p>
        </div>
        <Button onClick={() => { setForm({}); setFormError(null); setOpen(true); }}>+ New</Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                {columns.map((c) => <th key={c.key} className="px-5 py-3">{c.label}</th>)}
                {rowAction && <th className="px-5 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={columns.length} className="px-5 py-10 text-center text-ink-400">Loading…</td></tr>}
              {error && <tr><td colSpan={columns.length} className="px-5 py-10 text-center text-red-500">{error}</td></tr>}
              {!loading && !error && items.length === 0 &&
                <tr><td colSpan={columns.length} className="px-5 py-10 text-center text-ink-400">Nothing here yet — create your first {title.toLowerCase().replace(/s$/, "")}.</td></tr>}
              {items.map((row: any) => (
                <tr key={row.id} className="border-b border-ink-100 last:border-0 hover:bg-ink-50/60">
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-3.5 text-ink-700">
                      {c.render ? c.render(row)
                        : c.badge ? <Badge value={row[c.key]} />
                        : c.money ? <span className="font-medium">{fmtMoney(row[c.key])}</span>
                        : (row[c.key] ?? "—")}
                    </td>
                  ))}
                  {rowAction && (
                    <td className="px-5 py-3.5 text-right">
                      {(!rowAction.show || rowAction.show(row)) && (
                        <button onClick={() => { setActionRow(row); setActionForm({}); setActionError(null); }}
                          className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                          {rowAction.label}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={`New ${title.replace(/s$/, "")}`}>
        <form onSubmit={submit} className="space-y-4">
          {formFields.map((f) => (
            <FormInput key={f.name} field={f} value={form[f.name] ?? ""} onChange={(v) => setForm((s) => ({ ...s, [f.name]: v }))} />
          ))}
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      {rowAction && (
        <Modal open={!!actionRow} onClose={() => setActionRow(null)} title={rowAction.label}>
          <form onSubmit={submitAction} className="space-y-4">
            {rowAction.fields.map((f) => (
              <FormInput key={f.name} field={f} value={actionForm[f.name] ?? ""} onChange={(v) => setActionForm((s) => ({ ...s, [f.name]: v }))} />
            ))}
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setActionRow(null)}>Cancel</Button>
              <Button type="submit" disabled={actionSaving}>{actionSaving ? "Saving…" : "Confirm"}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function FormInput({ field, value, onChange }: { field: FormField; value: any; onChange: (v: any) => void }) {
  const remote = field.optionsFrom ? useList(field.optionsFrom.endpoint) : null;
  if (field.type === "select") {
    const opts = field.options ?? (remote?.items ?? []).map((o: any) => ({ value: o.id, label: o[field.optionsFrom!.labelKey] }));
    return (
      <Select label={field.label} required={field.required} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select…</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    );
  }
  return <Field label={field.label} type={field.type ?? "text"} required={field.required}
    value={value} onChange={(e) => onChange(e.target.value)} />;
}

function fmtMoney(v: any) {
  const n = Number(v ?? 0);
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}
