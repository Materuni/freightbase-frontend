"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useList } from "@/lib/useList";
import { Button, Card, Badge, Field, Select, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { ListFilterBar, ListTabRibbon, countActiveFilters, filterFieldClass } from "@/components/ListFiltersCollapse";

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
  optionsFrom?: { endpoint: string; labelKey: string; formatLabel?: (raw: string) => string };
}

export interface RowAction {
  label: string;
  path: (row: any) => string;
  fields: FormField[];
  show?: (row: any) => boolean;
}

export interface QuickFilter {
  name: string;
  label: string;
  options: { value: string; label: string }[];
}

export interface ResourceTab {
  key: string;
  label: string;
  /** Query params applied while this tab is active. Empty / omitted = All. */
  filters?: Record<string, string>;
}

export function ResourcePage({
  title, subtitle, endpoint, columns, formFields, rowAction, icon,
  analytics, search, quickFilters, tabs, canCreate = true, canEdit = false, createHref, onNewClick, createLabel = "+ New",
}: {
  title: string; subtitle: string; endpoint: string;
  columns: Column[]; formFields: FormField[]; rowAction?: RowAction;
  icon?: React.ReactNode;
  /** Rendered between the header and the toolbar — e.g. a stat row built from /api/v1/analytics/. */
  analytics?: React.ReactNode;
  /** Custom create handler — opens a dedicated modal instead of the inline form. */
  onNewClick?: () => void;
  /** Enables a debounced free-text search box, sent as ?search= (server-side, via each viewset's search_fields). */
  search?: { placeholder?: string };
  /** Renders as select dropdowns, each sent as ?<name>=<value> (server-side, via filterset_fields). */
  quickFilters?: QuickFilter[];
  /** Status/scope ribbon below search. Selecting a tab merges `filters` into the list query. */
  tabs?: ResourceTab[];
  /** Hides the "+ New" button/modal for a role the backend wouldn't let create
   * this resource anyway — a UX convenience, never the only enforcement
   * (the backend's own create permission is the real boundary). Default true
   * preserves every existing caller's behavior. */
  canCreate?: boolean;
  /** Shows a row Edit that PATCHes the same form fields. Default false. */
  canEdit?: boolean;
  /** When set, "+ New" navigates to this route instead of opening the inline create modal. */
  createHref?: string;
  /** Label for the page-level create button. */
  createLabel?: string;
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

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [tabKey, setTabKey] = useState(tabs?.[0]?.key ?? "all");
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const activeTab = tabs?.find((t) => t.key === tabKey) ?? tabs?.[0];
  const tabFilterKey = JSON.stringify(activeTab?.filters ?? {});

  const queryEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("search", searchQuery);
    for (const [k, v] of Object.entries(filterValues)) if (v) params.set(k, v);
    const selected = JSON.parse(tabFilterKey) as Record<string, string>;
    for (const [k, v] of Object.entries(selected)) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }, [endpoint, searchQuery, filterValues, tabFilterKey]);
  const filtersActive = !!searchQuery || Object.values(filterValues).some(Boolean) || tabFilterKey !== "{}";

  const { items, loading, error, reload } = useList(queryEndpoint);
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [editRow, setEditRow] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const showRowActions = Boolean(rowAction || canEdit);
  const colSpan = columns.length + (showRowActions ? 1 : 0);

  function resourceItemUrl(id: string) {
    const base = endpoint.split("?")[0].replace(/\/?$/, "/");
    return `${base}${id}/`;
  }

  function openCreate() {
    setEditRow(null);
    setForm({});
    setFormError(null);
    setOpen(true);
  }

  function openEdit(row: any) {
    const next: Record<string, any> = {};
    for (const f of formFields) next[f.name] = row[f.name] ?? "";
    setEditRow(row);
    setForm(next);
    setFormError(null);
    setOpen(true);
  }

  function closeForm() {
    setOpen(false);
    setEditRow(null);
    setForm({});
    setFormError(null);
  }

  useEffect(() => {
    // Deep-link support for sidebar "Create X" subItems (?action=create) —
    // never opens for a role that can't create, so a stale/shared link
    // never bypasses the same gate the button itself respects.
    if (canCreate && !createHref && searchParams.get("action") === "create") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editRow) await api.patch(resourceItemUrl(editRow.id), form);
      else await api.post(endpoint, form);
      closeForm();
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
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">{icon && <span className="text-brand-500">{icon}</span>} {title}</h1>
          <p className="text-sm text-ink-500">{subtitle}</p>
        </div>
        {canCreate && (
          createHref ? (
            <Link href={createHref}><Button>{createLabel}</Button></Link>
          ) : onNewClick ? (
            <Button onClick={onNewClick}>{createLabel}</Button>
          ) : (
            <Button onClick={openCreate}>{createLabel}</Button>
          )
        )}
      </div>

      {analytics && <div className="mb-6">{analytics}</div>}

      <Card className="overflow-hidden">
      {(search || quickFilters?.length || tabs?.length) && (
        <ListFilterBar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder={search?.placeholder ?? "Search…"}
          activeFilterCount={countActiveFilters(filterValues)}
          onClear={() => setFilterValues({})}
          tabs={tabs?.length ? (
            <ListTabRibbon
              items={tabs.map((t) => ({ key: t.key, label: t.label }))}
              value={activeTab?.key ?? tabKey}
              onChange={setTabKey}
            />
          ) : undefined}
        >
          {quickFilters && quickFilters.length > 0
            ? quickFilters.map((f) => (
              <select
                key={f.name}
                value={filterValues[f.name] ?? ""}
                onChange={(e) => setFilterValues((s) => ({ ...s, [f.name]: e.target.value }))}
                className={filterFieldClass}
              >
                <option value="">{f.label}: All</option>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ))
            : null}
        </ListFilterBar>
      )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
                {columns.map((c) => <th key={c.key} className="px-5 py-3">{c.label}</th>)}
                {showRowActions && <th className="px-5 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-ink-100 last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-3.5">
                      <div className="h-4 w-full max-w-32 animate-pulse rounded bg-ink-100" />
                    </td>
                  ))}
                    {showRowActions && <td className="px-5 py-3.5" />}
                </tr>
              ))}
              {error && <tr><td colSpan={colSpan} className="px-5 py-10 text-center text-red-500">{error}</td></tr>}
              {!loading && !error && items.length === 0 && (
                <tr><td colSpan={colSpan} className="px-5 py-10 text-center text-ink-400">
                  {filtersActive ? "Nothing matches your search/filters."
                    : canCreate ? `Nothing here yet — create your first ${title.toLowerCase().replace(/s$/, "")}.`
                    : "Nothing here yet."}
                </td></tr>
              )}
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
                  {showRowActions && (
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        {canEdit && (
                          <RowActionButton type="button" onClick={() => openEdit(row)}>Edit</RowActionButton>
                        )}
                        {rowAction && (!rowAction.show || rowAction.show(row)) && (
                          <button onClick={() => { setActionRow(row); setActionForm({}); setActionError(null); }}
                            className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                            {rowAction.label}
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open && !createHref} onClose={closeForm}
        title={`${editRow ? "Edit" : "New"} ${title.replace(/s$/, "")}`}
        subtitle={editRow
          ? `Update this ${title.replace(/s$/, "").toLowerCase()}.`
          : `Add a ${title.replace(/s$/, "").toLowerCase()} to this workspace.`}>
        <form onSubmit={submit} className="space-y-4">
          {formFields.map((f) => (
            <FormInput key={f.name} field={f} value={form[f.name] ?? ""} onChange={(v) => setForm((s) => ({ ...s, [f.name]: v }))} />
          ))}
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={closeForm}>Cancel</Button>
            <Button type="submit" loading={saving}>{editRow ? "Save" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      {rowAction && (
        <Modal open={!!actionRow} onClose={() => setActionRow(null)} title={rowAction.label}
          subtitle="Review the details below, then confirm this action.">
          <form onSubmit={submitAction} className="space-y-4">
            {rowAction.fields.map((f) => (
              <FormInput key={f.name} field={f} value={actionForm[f.name] ?? ""} onChange={(v) => setActionForm((s) => ({ ...s, [f.name]: v }))} />
            ))}
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setActionRow(null)}>Cancel</Button>
              <Button type="submit" loading={actionSaving}>Confirm</Button>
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
    const opts = field.options ?? (remote?.items ?? []).map((o: any) => {
      const raw = o[field.optionsFrom!.labelKey];
      const formatted = field.optionsFrom?.formatLabel?.(raw);
      return { value: o.id, label: formatted || raw };
    });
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
