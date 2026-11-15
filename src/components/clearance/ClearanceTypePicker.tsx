"use client";
import { useEffect, useMemo, useState } from "react";
import { fetchAllListItems } from "@/lib/fetchAllListItems";
import { SearchableSelect, type SearchableOption } from "@/components/SearchableSelect";

interface TypeRow { id: string; name: string }
interface SubTypeRow { id: string; name: string; clearance_file_type: string }

export type TypePickerMode = "grouped" | "leaf";

/** Old seed types the form never offered. */
const PLACEHOLDERS = new Set(["Import", "Export", "Ex-bond", "Direct", "Reexport"]);

/**
 * One field for the clearance type and its subtype: pick "Air Import" or
 * "Air Import › Personal effects" and both are set (the server checks they
 * belong together). Typing a subtype's name finds it and shows its type.
 *
 * - grouped: every type, each followed by its subtypes; a type can be picked on its own.
 * - leaf: a type that has subtypes is not offered on its own — pick one of its subtypes.
 */
export function ClearanceTypePicker({ fileType, subType, onChange, mode = "leaf", label = "Clearance type", error, hint }: {
  fileType: string;
  subType: string;
  onChange: (next: { fileType: string; subType: string }) => void;
  mode?: TypePickerMode;
  label?: string;
  error?: string;
  /** Pass "" to hide the line under the field. */
  hint?: string;
}) {
  const [types, setTypes] = useState<TypeRow[]>([]);
  const [subTypes, setSubTypes] = useState<SubTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      fetchAllListItems<TypeRow>("/api/v1/clearance-file-types/"),
      fetchAllListItems<SubTypeRow>("/api/v1/clearance-sub-file-types/").catch(() => [] as SubTypeRow[]),
    ])
      .then(([t, s]) => {
        if (!live) return;
        setTypes(t);
        setSubTypes(s);
        setLoadError(t.length ? null : "No clearance types are set up for this workspace yet.");
      })
      .catch(() => { if (live) setLoadError("Couldn't load clearance types."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  const options = useMemo<SearchableOption[]>(() => {
    const preferred = types.filter((t) => !PLACEHOLDERS.has(t.name));
    const shown = (preferred.length ? preferred : types).slice().sort((a, b) => a.name.localeCompare(b.name));
    const out: SearchableOption[] = [];
    for (const t of shown) {
      const subs = subTypes.filter((s) => s.clearance_file_type === t.id).sort((a, b) => a.name.localeCompare(b.name));
      if (mode === "grouped" || subs.length === 0) {
        out.push({
          value: `t:${t.id}`, label: t.name,
          description: subs.length ? `${subs.length} subtype${subs.length === 1 ? "" : "s"} below` : undefined,
        });
      }
      for (const s of subs) {
        out.push({
          value: `s:${s.id}`,
          label: mode === "grouped" ? `${t.name} › ${s.name}` : s.name,
          description: mode === "grouped" ? undefined : t.name,
        });
      }
    }
    return out;
  }, [types, subTypes, mode]);

  const value = subType ? `s:${subType}` : fileType ? `t:${fileType}` : "";

  return (
    <SearchableSelect
      label={label}
      value={value}
      onChange={(v) => {
        if (!v) return onChange({ fileType: "", subType: "" });
        const [kind, id] = v.split(":");
        if (kind === "s") {
          const parent = subTypes.find((s) => s.id === id)?.clearance_file_type ?? "";
          onChange({ fileType: parent, subType: id });
        } else {
          onChange({ fileType: id, subType: "" });
        }
      }}
      options={options}
      loadingOptions={loading}
      placeholder={mode === "leaf" ? "Search type or subtype" : "Search a type, or a subtype under it"}
      emptyHint={loadError ?? "No matching type"}
      hint={hint ?? (mode === "leaf" ? "A subtype brings its type with it." : "Pick a subtype and its type is set with it.")}
      error={error ?? loadError ?? undefined}
    />
  );
}
