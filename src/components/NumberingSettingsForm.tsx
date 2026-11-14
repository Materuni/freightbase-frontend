"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Card, RowActionButton } from "@/components/primitives";

interface NumberSequence {
  key: string;
  label: string;
  year: number;
  next_number: number;
  next_formatted: string;
}

/**
 * The next number each numbered document will get this year. A company that
 * joins mid-year sets its clearance files (or trips) to carry on from its
 * own numbering instead of starting again at 1.
 */
export function NumberingSettingsForm() {
  const canEdit = usePermissions((s) => s.isOwnerOrHOD);
  const [rows, setRows] = useState<NumberSequence[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);

  useEffect(() => {
    api.get("/api/v1/number-sequences/")
      .then((r) => setRows(r.data))
      .catch(() => setLoadError("Couldn't load numbering."));
  }, []);

  function startEdit(row: NumberSequence) {
    setEditing(row.key);
    setValue(String(row.next_number));
    setRowError(null);
    setSavedKey(null);
  }

  async function save(row: NumberSequence) {
    const next = Number(value);
    if (!Number.isInteger(next) || next < 1) {
      setRowError("Enter a whole number, 1 or more.");
      return;
    }
    setSaving(true);
    setRowError(null);
    try {
      const { data } = await api.patch(`/api/v1/number-sequences/${row.key}/`, { next_number: next, year: row.year });
      setRows((prev) => (prev ?? []).map((r) => (r.key === row.key ? data : r)));
      setEditing(null);
      setSavedKey(row.key);
    } catch (e: any) {
      const d = e.response?.data;
      const message = Array.isArray(d?.next_number) ? d.next_number[0] : d?.detail;
      setRowError(typeof message === "string" ? message : "Couldn't save the number.");
    } finally {
      setSaving(false);
    }
  }

  if (!rows) {
    return <p className="text-sm text-ink-400">{loadError ?? "Loading numbering…"}</p>;
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-ink-900">Document numbers</h2>
      <p className="mt-1 text-sm text-ink-500">
        Numbers run in order and start again at 1 each year. If you are carrying on from existing files,
        set the next number once — for example 407 if your last clearance file was 406.
      </p>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-200 text-left text-xs font-medium text-ink-500">
              <th className="px-3 py-2">Document</th>
              <th className="px-3 py-2">Next number ({rows[0]?.year})</th>
              {canEdit && <th className="px-3 py-2" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-ink-100 last:border-0 align-top">
                <td className="px-3 py-3 font-medium text-ink-900">{row.label}</td>
                <td className="px-3 py-3">
                  {editing === row.key ? (
                    <div>
                      <input
                        type="number" min={1} step={1} inputMode="numeric" autoFocus
                        aria-label={`Next number for ${row.label}`}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") save(row); if (e.key === "Escape") setEditing(null); }}
                        className="w-32 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-sm tabular-nums text-ink-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                      {rowError && <p className="mt-1 text-xs text-error-700">{rowError}</p>}
                    </div>
                  ) : (
                    <span className="tabular-nums text-ink-800">
                      {row.next_formatted}
                      {savedKey === row.key && <span className="ml-2 text-xs text-success-700">Saved</span>}
                    </span>
                  )}
                </td>
                {canEdit && (
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    {editing === row.key ? (
                      <span className="inline-flex gap-2">
                        <RowActionButton onClick={() => save(row)} disabled={saving}>{saving ? "Saving…" : "Save"}</RowActionButton>
                        <RowActionButton tone="ink" onClick={() => setEditing(null)} disabled={saving}>Cancel</RowActionButton>
                      </span>
                    ) : (
                      <RowActionButton tone="ink" onClick={() => startEdit(row)}>Change</RowActionButton>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!canEdit && (
        <p className="mt-4 text-xs text-ink-400">Only an owner, administrator or head of department can change these.</p>
      )}
    </Card>
  );
}
