"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { DEFAULT_PAGE_SIZE, useList, usePagedList } from "@/lib/useList";
import { stripFilterParams, usePersistedFilters } from "@/lib/persistFilters";
import { useTabCounts, type TabCountSpec } from "@/lib/useTabCounts";
import { fieldPlaceholder } from "@/lib/placeholders";
import { Button, Card, Badge, Field, Select, RowActionButton } from "@/components/primitives";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Pagination } from "@/components/Pagination";
import { ListTabRibbon, countActiveFilters, filterFieldClass, FilterDateRange, FilterField } from "@/components/ListFiltersCollapse";
import { DataTableToolbar, EmptyState, ErrorState, Skeleton } from "@/components/application";
import { ListCardHeader } from "@/components/ListCardHeader";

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
  /** "money": thousand-separated while typing, sent without commas. */
  type?: "text" | "number" | "money" | "date" | "select";
  required?: boolean;
  /** Overrides the placeholder derived from `label` by `fieldPlaceholder`. */
  placeholder?: string;
  options?: { value: string; label: string }[];
  optionsFrom?: { endpoint: string; labelKey: string; formatLabel?: (raw: string) => string };
}

export interface RowAction {
  label: string;
  path: (row: any) => string;
  fields: FormField[];
  show?: (row: any) => boolean;
}

export type QuickFilter =
  | {
      type?: "select";
      name: string;
      label: string;
      options: { value: string; label: string }[];
    }
  | {
      type: "text";
      name: string;
      label: string;
      placeholder?: string;
    }
  | {
      type: "searchable";
      name: string;
      label: string;
      endpoint: string;
      labelKey?: string;
      mapItem?: (item: any) => { value: string; label: string; description?: string };
      formatLabel?: (label: string) => string;
      placeholder?: string;
      minSearchLength?: number;
    }
  | {
      type: "dates";
      afterName: string;
      beforeName: string;
      label: string;
    };

export interface ResourceTab {
  key: string;
  label: string;
  /** Query params applied while this tab is active. Empty / omitted = All. */
  filters?: Record<string, string>;
}

function quickFilterNames(f: QuickFilter): string[] {
  if (f.type === "dates") return [f.afterName, f.beforeName];
  return [f.name];
}

export function ResourcePage({
  title, subtitle, endpoint, columns, formFields, rowAction, icon,
  analytics, search, quickFilters, tabs, persistKey, canCreate = true, canEdit = false, createHref, onNewClick, createLabel = "+ New",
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
  /** Filter strip controls, each sent as query params (django-filter / filterset_fields). */
  quickFilters?: QuickFilter[];
  /** Status/scope ribbon below search. Selecting a tab merges `filters` into the list query. */
  tabs?: ResourceTab[];
  /** sessionStorage key for strip values (not search, not tab). */
  persistKey?: string;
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
      await api.post(rowAction!.path(actionRow), stripMoneyCommas(actionForm, rowAction!.fields));
      setActionRow(null); setActionForm({}); reload();
    } catch (err: any) {
      const d = err.response?.data;
      setActionError(typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Action failed");
    } finally { setActionSaving(false); }
  }

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { values: filterValues, setValues: setFilterValues, clear: clearFilters, ready: filtersReady } = usePersistedFilters(persistKey);
  const [tabKey, setTabKey] = useState(tabs?.[0]?.key ?? "all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const activeTab = tabs?.find((t) => t.key === tabKey) ?? tabs?.[0];
  const tabFilters = activeTab?.filters ?? {};
  const tabFilterKey = JSON.stringify(tabFilters);
  const tabParamKeys = Object.keys(tabFilters);

  const queryEndpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("search", searchQuery);
    for (const [k, v] of Object.entries(stripFilterParams(filterValues))) {
      if (tabParamKeys.includes(k)) continue;
      params.set(k, v);
    }
    const selected = JSON.parse(tabFilterKey) as Record<string, string>;
    for (const [k, v] of Object.entries(selected)) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }, [endpoint, searchQuery, filterValues, tabFilterKey, tabParamKeys]);
  const filtersActive = !!searchQuery || countActiveFilters(filterValues) > 0 || tabFilterKey !== "{}";

  useEffect(() => { setPage(1); }, [searchQuery, filterValues, tabFilterKey]);

  const { items, count, loading, error, reload: reloadList } = usePagedList(queryEndpoint, page, pageSize, !persistKey || filtersReady);
  const [countsRev, setCountsRev] = useState(0);
  const reload = useCallback(() => {
    reloadList();
    setCountsRev((n) => n + 1);
  }, [reloadList]);

  const sharedCountParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (searchQuery) params.search = searchQuery;
    Object.assign(params, stripFilterParams(filterValues));
    return params;
  }, [searchQuery, filterValues]);
  const tabCountSpecs = useMemo(
    (): TabCountSpec[] => (tabs ?? []).map((t) => ({ key: t.key, params: t.filters ?? {} })),
    [tabs],
  );
  const tabCounts = useTabCounts(
    endpoint,
    tabCountSpecs,
    sharedCountParams,
    Boolean(tabs?.length) && (!persistKey || filtersReady),
    countsRev,
  );
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [editRow, setEditRow] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const showRowActions = Boolean(rowAction || canEdit);
  const colSpan = columns.length + (showRowActions ? 1 : 0);
  const activeFilterCount = countActiveFilters(filterValues);
  const hasStrip = Boolean(quickFilters?.length);

  function setFilter(name: string, value: string, label?: string) {
    setFilterValues((s) => {
      const next = { ...s, [name]: value };
      if (label !== undefined) next[`${name}__label`] = label;
      if (!value) delete next[`${name}__label`];
      return next;
    });
  }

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
      const payload = stripMoneyCommas(form, formFields);
      if (editRow) await api.patch(resourceItemUrl(editRow.id), payload);
      else await api.post(endpoint, payload);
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
      {analytics && <div className="mb-6">{analytics}</div>}

      <Card className="overflow-visible">
      <ListCardHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        actions={canCreate ? (
          createHref ? (
            <Link href={createHref}><Button plus>{createLabel.replace(/^\+\s*/, "")}</Button></Link>
          ) : onNewClick ? (
            <Button plus onClick={onNewClick}>{createLabel.replace(/^\+\s*/, "")}</Button>
          ) : (
            <Button plus onClick={openCreate}>{createLabel.replace(/^\+\s*/, "")}</Button>
          )
        ) : undefined}
      />
      {(search || hasStrip || tabs?.length) && (
        <DataTableToolbar
          embedded
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder={search?.placeholder ?? "Search…"}
          activeFilterCount={activeFilterCount}
          onClear={hasStrip ? clearFilters : undefined}
          defaultOpen={activeFilterCount > 0}
          tabs={tabs?.length ? (
            <ListTabRibbon
              items={tabs.map((t) => ({ key: t.key, label: t.label, count: tabCounts[t.key] ?? 0 }))}
              value={activeTab?.key ?? tabKey}
              onChange={setTabKey}
            />
          ) : undefined}
        >
          {hasStrip
            ? quickFilters!.map((f) => {
              const disabled = quickFilterNames(f).some((n) => tabParamKeys.includes(n));
              if (f.type === "text") {
                return (
                  <FilterField key={f.name} label={f.label}>
                    <input
                      value={filterValues[f.name] ?? ""}
                      disabled={disabled}
                      onChange={(e) => setFilter(f.name, e.target.value)}
                      placeholder={f.placeholder ?? f.label}
                      className={filterFieldClass}
                    />
                  </FilterField>
                );
              }
              if (f.type === "searchable") {
                return (
                  <SearchableSelect
                    key={f.name}
                    label={f.label}
                    placeholder={f.placeholder ?? `Search ${f.label.toLowerCase()}…`}
                    value={filterValues[f.name] ?? ""}
                    disabled={disabled}
                    endpoint={f.endpoint}
                    minSearchLength={f.minSearchLength ?? 0}
                    emptyHint={f.minSearchLength ? `Type to search ${f.label.toLowerCase()}…` : undefined}
                    formatLabel={f.formatLabel}
                    mapItem={f.mapItem ?? ((item: any) => ({
                      value: item.id,
                      label: String(item[f.labelKey ?? "name"] ?? item.id),
                    }))}
                    initialOption={
                      filterValues[f.name]
                        ? { value: filterValues[f.name], label: filterValues[`${f.name}__label`] || "Selected" }
                        : null
                    }
                    onChange={(v, opt) => setFilter(f.name, v, opt?.label)}
                  />
                );
              }
              if (f.type === "dates") {
                return (
                  <FilterDateRange
                    key={`${f.afterName}-${f.beforeName}`}
                    label={f.label}
                    after={filterValues[f.afterName] ?? ""}
                    before={filterValues[f.beforeName] ?? ""}
                    disabled={disabled}
                    onAfter={(v) => setFilter(f.afterName, v)}
                    onBefore={(v) => setFilter(f.beforeName, v)}
                  />
                );
              }
              return (
                <FilterField key={f.name} label={f.label}>
                  <Select
                    value={filterValues[f.name] ?? ""}
                    disabled={disabled}
                    onChange={(e) => setFilter(f.name, e.target.value)}
                  >
                    <option value="">All</option>
                    {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                </FilterField>
              );
            })
            : null}
        </DataTableToolbar>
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
                      <Skeleton className="h-4 w-full max-w-32" />
                    </td>
                  ))}
                    {showRowActions && <td className="px-5 py-3.5" />}
                </tr>
              ))}
              {error && <tr><td colSpan={colSpan}><ErrorState title="Could not load this list" message={error} /></td></tr>}
              {!loading && !error && items.length === 0 && (
                <tr><td colSpan={colSpan}><EmptyState
                  title={filtersActive ? "No matching results" : "Nothing here yet"}
                  description={filtersActive ? "Try changing your search or filters."
                    : canCreate ? `Create your first ${title.toLowerCase().replace(/s$/, "")}.`
                    : "New records will appear here."}
                /></td></tr>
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
        <Pagination page={page} pageSize={pageSize} count={count} onPageChange={setPage} onPageSizeChange={setPageSize} />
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
          {formError && <p className="text-sm text-error-600">{formError}</p>}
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
            {actionError && <p className="text-sm text-error-600">{actionError}</p>}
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
        <option value="">{field.placeholder ?? "Select…"}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    );
  }
  if (field.type === "money") {
    return <Field label={field.label} type="text" inputMode="decimal" required={field.required}
      placeholder={field.placeholder ?? "0.00"}
      value={value === undefined || value === null ? "" : maskAmountInput(String(value), "")}
      onChange={(e) => onChange(maskAmountInput(e.target.value, ""))} />;
  }
  return <Field label={field.label} type={field.type ?? "text"} required={field.required}
    placeholder={field.placeholder ?? fieldPlaceholder(field.label, field.type)}
    value={value} onChange={(e) => onChange(e.target.value)} />;
}

function stripMoneyCommas(values: Record<string, any>, fields: FormField[]) {
  const out = { ...values };
  for (const f of fields) {
    if (f.type === "money" && typeof out[f.name] === "string") out[f.name] = parseAmountFromDisplay(out[f.name]);
  }
  return out;
}

function fmtMoney(v: any) {
  const n = Number(v ?? 0);
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}
