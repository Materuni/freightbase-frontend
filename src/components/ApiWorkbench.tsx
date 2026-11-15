"use client";

import { maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, usePagedList } from "@/lib/useList";
import { Badge, Button, Card, Checkbox, Field, PageLoader, RowActionButton, Select, TextArea } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Pagination } from "@/components/Pagination";
import { MultiSelect } from "@/components/MultiSelect";
import { useList } from "@/lib/useList";
import { fieldPlaceholder } from "@/lib/placeholders";
import { ListCardHeader } from "@/components/ListCardHeader";
import { ListTabRibbon } from "@/components/ListFiltersCollapse";
import { newPaymentKey } from "@/lib/paymentKey";

export type WorkbenchField = {
  name: string;
  label: string;
  /** "money": thousand-separated while typing, sent without commas. */
  type?: "text" | "number" | "money" | "date" | "textarea" | "select" | "checkbox" | "searchable" | "multi-searchable";
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: Array<{ value: string; label: string }>;
  endpoint?: string;
  labelKey?: string;
  defaultValue?: string | boolean | string[];
  serialize?: (value: any) => any;
  show?: (form: Record<string, any>) => boolean;
};

export type WorkbenchColumn = {
  key: string;
  label: string;
  badge?: boolean;
  money?: boolean;
  date?: boolean;
  render?: (row: any) => React.ReactNode;
};

export type WorkbenchAction = {
  label: string;
  path: (row: any) => string;
  method?: "get" | "post" | "patch";
  fields?: WorkbenchField[];
  show?: (row: any) => boolean;
  tone?: "brand" | "error" | "ink";
  description?: string;
  submitLabel?: string;
  resultTitle?: string;
  /** Moves money: sends an idempotency_key made when the dialog opens, so a retry can't pay twice. */
  payment?: boolean;
};

export type WorkbenchResource = {
  key: string;
  label: string;
  description: string;
  endpoint: string;
  columns: WorkbenchColumn[];
  fields?: WorkbenchField[];
  actions?: WorkbenchAction[];
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canView?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /** Ribbon above the table; the active tab's params are added to the list query. */
  tabs?: Array<{ key: string; label: string; params?: Record<string, string> }>;
  /** Rendered above the table, e.g. totals for the list. */
  summary?: React.ReactNode;
  /** Called after a record is created, changed, removed or acted on. */
  onChanged?: () => void;
};

export type WorkbenchInsight = {
  label: string;
  endpoint: string;
  helper: string;
  value?: (data: any) => string | number;
};

function apiError(error: any, fallback: string) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    return Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : String(value)}`).join(" · ");
  }
  return fallback;
}

function createDefaults(fields: WorkbenchField[] = []) {
  return Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? (field.type === "checkbox" ? false : field.type === "multi-searchable" ? [] : "")]));
}

function cleanPayload(form: Record<string, any>, fields: WorkbenchField[] = []) {
  const result: Record<string, any> = {};
  for (const field of fields) {
    if (field.show && !field.show(form)) continue;
    const value = form[field.name];
    if (field.type === "checkbox") result[field.name] = Boolean(value);
    else if (value !== "" && value !== undefined) {
      const clean = field.type === "money" ? parseAmountFromDisplay(String(value)) : value;
      result[field.name] = field.serialize ? field.serialize(clean) : clean;
    }
  }
  return result;
}

function formatCell(row: any, column: WorkbenchColumn) {
  if (column.render) return column.render(row);
  const value = row[column.key];
  if (column.badge) return <Badge value={String(value ?? "unknown")} />;
  if (column.money) return <span className="font-semibold tabular-nums">{row.currency ? `${row.currency} ` : ""}{Number(value || 0).toLocaleString()}</span>;
  if (column.date && value) return new Date(value).toLocaleDateString("en-GB");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  return value ?? "—";
}

function WorkbenchInput({ field, value, onChange }: { field: WorkbenchField; value: any; onChange: (value: any) => void }) {
  const placeholder = field.placeholder ?? fieldPlaceholder(field.label, field.type);
  if (field.type === "multi-searchable" && field.endpoint) return <RemoteMultiSelect field={field} value={Array.isArray(value) ? value : []} onChange={onChange} />;
  if (field.type === "textarea") {
    return <TextArea label={field.label} hint={field.hint} required={field.required} placeholder={placeholder} value={value ?? ""} onChange={(event) => onChange(event.target.value)} />;
  }
  if (field.type === "checkbox") {
    return (
      <Checkbox
        className="flex w-full rounded-xl border border-ink-200 bg-ink-50/60 px-4 py-3"
        label={<span className="font-semibold">{field.label}</span>}
        hint={field.hint}
        checked={Boolean(value)}
        onChange={(event) => onChange(event.target.checked)}
      />
    );
  }
  if (field.type === "searchable" && field.endpoint) {
    return (
      <SearchableSelect
        label={field.label}
        endpoint={field.endpoint}
        value={value ?? ""}
        placeholder={field.placeholder ?? `Search ${field.label.toLowerCase()}…`}
        mapItem={(item: any) => ({ value: item.id, label: String(item[field.labelKey ?? "name"] ?? item.display_name ?? item.id) })}
        onChange={(next) => onChange(next)}
      />
    );
  }
  if (field.type === "select") {
    return (
      <Select label={field.label} required={field.required} value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
        <option value="">Select…</option>
        {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </Select>
    );
  }
  if (field.type === "money") {
    return <Field label={field.label} hint={field.hint} required={field.required} placeholder={field.placeholder ?? "0.00"} type="text" inputMode="decimal" value={value === undefined || value === null || value === "" ? "" : maskAmountInput(String(value), "")} onChange={(event) => onChange(maskAmountInput(event.target.value, ""))} />;
  }
  return <Field label={field.label} hint={field.hint} required={field.required} placeholder={placeholder} type={field.type ?? "text"} value={value ?? ""} onChange={(event) => onChange(event.target.value)} />;
}

function RemoteMultiSelect({ field, value, onChange }: { field: WorkbenchField; value: string[]; onChange: (value: string[]) => void }) {
  const { items, loading } = useList(field.endpoint!);
  return <MultiSelect label={field.label} hint={field.hint} values={value} onChange={onChange} disabled={loading} placeholder={loading ? "Loading…" : (field.placeholder ?? `Select ${field.label.toLowerCase()}…`)} options={items.map((item: any) => ({ value: item.id, label: String(item[field.labelKey ?? "name"] ?? item.id) }))} />;
}

function DetailViewer({ resource, row, onClose }: { resource: WorkbenchResource; row: any | null; onClose: () => void }) {
  const [detail, setDetail] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!row) return;
    setDetail(null); setError(null);
    api.get(`${resource.endpoint}${row.id}/`).then((response) => setDetail(response.data)).catch((reason) => setError(apiError(reason, "Could not load this record.")));
  }, [resource.endpoint, row]);
  return (
    <Modal open={Boolean(row)} onClose={onClose} size="lg" title={resource.label.replace(/s$/, "")} subtitle="Complete API record">
      {error && <p className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>}
      {!error && !detail && <PageLoader fill={false} label="Loading record…" />}
      {detail && (
        <dl className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          {Object.entries(detail).filter(([, value]) => value !== null && value !== "" && typeof value !== "object").map(([key, value]) => (
            <div key={key} className="rounded-xl border border-ink-100 bg-ink-50/60 px-4 py-3">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{key.replaceAll("_", " ")}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-ink-800">{typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </Modal>
  );
}

function ResourcePane({ resource }: { resource: WorkbenchResource }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [tab, setTab] = useState(resource.tabs?.[0]?.key ?? "");
  const endpoint = useMemo(() => {
    const params = new URLSearchParams(resource.tabs?.find((t) => t.key === tab)?.params ?? {});
    if (search) params.set("search", search);
    const qs = params.toString();
    return qs ? `${resource.endpoint}?${qs}` : resource.endpoint;
  }, [resource.endpoint, resource.tabs, search, tab]);
  const { items, count, loading, error, reload: reloadList } = usePagedList(endpoint, page, pageSize);
  const reload = () => { reloadList(); resource.onChanged?.(); };
  const [editing, setEditing] = useState<any | "new" | null>(null);
  const [viewing, setViewing] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionState, setActionState] = useState<{ row: any; action: WorkbenchAction; key: string } | null>(null);
  const [actionForm, setActionForm] = useState<Record<string, any>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<any | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  function openForm(row: any | "new") {
    setEditing(row); setFormError(null);
    setForm(row === "new" ? createDefaults(resource.fields) : Object.fromEntries((resource.fields ?? []).map((field) => [field.name, row[field.name] ?? field.defaultValue ?? (field.type === "checkbox" ? false : field.type === "multi-searchable" ? [] : "")])));
  }

  async function submitForm(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setFormError(null);
    try {
      const payload = cleanPayload(form, resource.fields);
      if (editing === "new") await api.post(resource.endpoint, payload);
      else await api.patch(`${resource.endpoint}${editing.id}/`, payload);
      setEditing(null); reload();
    } catch (reason) { setFormError(apiError(reason, "Could not save this record.")); }
    finally { setSaving(false); }
  }

  async function remove(row: any) {
    if (!window.confirm("Remove this record? This action may not be reversible.")) return;
    try { await api.delete(`${resource.endpoint}${row.id}/`); reload(); }
    catch (reason) { window.alert(apiError(reason, "Could not remove this record.")); }
  }

  function openAction(row: any, action: WorkbenchAction) {
    setActionState({ row, action, key: newPaymentKey() }); setActionForm(createDefaults(action.fields)); setActionError(null); setActionResult(null);
  }

  async function submitAction(event: React.FormEvent) {
    event.preventDefault();
    if (!actionState) return;
    setSaving(true); setActionError(null);
    try {
      const { row, action } = actionState;
      const method = action.method ?? "post";
      const response = method === "get"
        ? await api.get(action.path(row))
        : await api[method](action.path(row), {
          ...cleanPayload(actionForm, action.fields),
          ...(action.payment ? { idempotency_key: actionState.key } : {}),
        });
      if (method === "get" || action.resultTitle) setActionResult(response.data);
      else { setActionState(null); reload(); }
    } catch (reason) { setActionError(apiError(reason, "The action could not be completed.")); }
    finally { setSaving(false); }
  }

  const canCreate = resource.canCreate ?? Boolean(resource.fields?.length);
  const canEdit = resource.canEdit ?? Boolean(resource.fields?.length);
  return (
    <div>
      {resource.summary}
      <Card className="overflow-hidden">
        <ListCardHeader
          as="h2" title={resource.label} subtitle={resource.description}
          actions={canCreate ? <Button onClick={() => openForm("new")}>+ New {resource.label.replace(/s$/, "").toLowerCase()}</Button> : undefined}
        />
        {resource.tabs?.length ? (
          <ListTabRibbon items={resource.tabs.map((t) => ({ key: t.key, label: t.label }))} value={tab} onChange={(key) => { setTab(key); setPage(1); }} />
        ) : null}
        <div className="border-b border-ink-100 bg-ink-50/50 p-4">
          <Field aria-label="Search" placeholder={resource.searchPlaceholder ?? `Search ${resource.label.toLowerCase()}…`} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="max-w-md" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
              {resource.columns.map((column) => <th key={column.key} className="px-5 py-3">{column.label}</th>)}<th className="px-5 py-3 text-right">Actions</th>
            </tr></thead>
            <tbody>
              {loading && Array.from({ length: 5 }).map((_, index) => <tr key={index} className="border-b border-ink-100"><td colSpan={resource.columns.length + 1} className="px-5 py-4"><div className="h-4 animate-pulse rounded bg-ink-100" /></td></tr>)}
              {error && <tr><td colSpan={resource.columns.length + 1} className="px-5 py-10 text-center text-error-600">{error}</td></tr>}
              {!loading && !error && items.length === 0 && <tr><td colSpan={resource.columns.length + 1} className="px-5 py-12 text-center text-ink-400">{resource.emptyMessage ?? "No records found."}</td></tr>}
              {items.map((row: any) => <tr key={row.id} className="border-b border-ink-100 last:border-0 hover:bg-brand-50/30">
                {resource.columns.map((column) => <td key={column.key} className="max-w-xs px-5 py-3.5 text-ink-700">{formatCell(row, column)}</td>)}
                <td className="px-5 py-3.5"><div className="flex flex-wrap justify-end gap-1.5">
                  {resource.canView !== false && <RowActionButton tone="ink" onClick={() => setViewing(row)}>View</RowActionButton>}
                  {canEdit && <RowActionButton onClick={() => openForm(row)}>Edit</RowActionButton>}
                  {(resource.actions ?? []).filter((action) => !action.show || action.show(row)).map((action) => <RowActionButton key={action.label} tone={action.tone} onClick={() => openAction(row, action)}>{action.label}</RowActionButton>)}
                  {resource.canDelete && <RowActionButton tone="error" onClick={() => remove(row)}>Remove</RowActionButton>}
                </div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </Card>

      <DetailViewer resource={resource} row={viewing} onClose={() => setViewing(null)} />
      <Modal open={editing !== null} onClose={() => setEditing(null)} size="lg" title={`${editing === "new" ? "New" : "Edit"} ${resource.label.replace(/s$/, "")}`} subtitle={resource.description}>
        <form onSubmit={submitForm} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(resource.fields ?? []).filter((field) => !field.show || field.show(form)).map((field) => <div key={field.name} className={field.type === "textarea" || field.type === "checkbox" ? "sm:col-span-2" : ""}><WorkbenchInput field={field} value={form[field.name]} onChange={(value) => setForm((current) => ({ ...current, [field.name]: value }))} /></div>)}
          {formError && <p className="sm:col-span-2 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{formError}</p>}
          <div className="flex justify-end gap-3 border-t border-ink-100 pt-4 sm:col-span-2"><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={saving}>{editing === "new" ? "Create" : "Save changes"}</Button></div>
        </form>
      </Modal>
      <Modal open={Boolean(actionState)} onClose={() => setActionState(null)} size="lg" title={actionState?.action.resultTitle ?? actionState?.action.label ?? "Action"} subtitle={actionState?.action.description ?? "Review and confirm this action."}>
        {actionResult ? <pre className="max-h-[60vh] overflow-auto rounded-xl bg-ink-950 p-4 text-xs text-white">{JSON.stringify(actionResult, null, 2)}</pre> : (
          <form onSubmit={submitAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(actionState?.action.fields ?? []).filter((field) => !field.show || field.show(actionForm)).map((field) => <div key={field.name} className={field.type === "textarea" || field.type === "checkbox" ? "sm:col-span-2" : ""}><WorkbenchInput field={field} value={actionForm[field.name]} onChange={(value) => setActionForm((current) => ({ ...current, [field.name]: value }))} /></div>)}
            {actionError && <p className="sm:col-span-2 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{actionError}</p>}
            <div className="flex justify-end gap-3 border-t border-ink-100 pt-4 sm:col-span-2"><Button type="button" variant="ghost" onClick={() => setActionState(null)}>Cancel</Button><Button type="submit" variant={actionState?.action.tone === "error" ? "danger" : "primary"} loading={saving}>{actionState?.action.submitLabel ?? "Confirm"}</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function ApiWorkbench({ title, subtitle, resources, icon, insights }: { title: string; subtitle: string; resources: WorkbenchResource[]; icon?: React.ReactNode; insights?: WorkbenchInsight[] }) {
  const [active, setActive] = useState(resources[0]?.key ?? "");
  const resource = resources.find((item) => item.key === active) ?? resources[0];
  if (!resource) return null;
  return (
    <div>
      <div className="mb-6"><h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">{icon && <span className="text-brand-500">{icon}</span>}{title}</h1><p className="mt-1 text-sm text-ink-500">{subtitle}</p></div>
      {insights?.length ? <ApiInsightCards insights={insights} /> : null}
      <div className="mb-6 overflow-x-auto"><div className="inline-flex min-w-full gap-1 rounded-2xl border border-ink-200 bg-white p-1.5 shadow-sm sm:min-w-0">
        {resources.map((item) => <button key={item.key} type="button" onClick={() => setActive(item.key)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${active === item.key ? "bg-deep-600 text-white shadow-sm" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"}`}>{item.label}</button>)}
      </div></div>
      <ResourcePane key={resource.key} resource={resource} />
    </div>
  );
}

export function ApiInsightCards({ insights }: { insights: WorkbenchInsight[] }) {
  return <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">{insights.map((insight) => <ApiInsightCard key={insight.endpoint} insight={insight} />)}</div>;
}

function ApiInsightCard({ insight }: { insight: WorkbenchInsight }) {
  const [data, setData] = useState<any | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.get(insight.endpoint).then((response) => setData(response.data)).catch(() => setFailed(true));
  }, [insight.endpoint]);
  const value = failed ? "Unavailable" : data === null ? "…" : insight.value
    ? insight.value(data)
    : Array.isArray(data) ? data.length : Array.isArray(data?.results) ? (data.count ?? data.results.length) : (data.count ?? data.total ?? "Ready");
  return <Card className="border-l-4 border-l-brand-500 p-4"><div className="text-xs font-bold uppercase tracking-wide text-ink-400">{insight.label}</div><div className={`mt-1 text-2xl font-bold ${failed ? "text-error-600" : "text-ink-900"}`}>{String(value)}</div><p className="mt-1 text-xs text-ink-500">{insight.helper}</p></Card>;
}
