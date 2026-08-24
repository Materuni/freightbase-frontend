"use client";
import { useList } from "@/lib/useList";
import { Select } from "@/components/primitives";
import { usePermissions } from "@/lib/permissions";

interface Branch {
  id: string;
  name: string;
  branch_code: string;
  balance_tzs: string;
  balance_usd: string;
  balance_kwacha: string;
  status: string;
}

interface BranchPickerProps {
  value: string | null;
  onChange: (branchId: string) => void;
  /** Default true — restricts to /branches/accessible/. Set false to list
   * every branch (e.g. a transfer's destination, which the picker's own
   * caller already knows should show branches beyond just the current
   * user's authorized set). */
  onlyAccessible?: boolean;
  /** Accepted for design.md §2 API compatibility but currently a no-op:
   * Branch has no per-branch currency restriction (every branch carries all
   * three balance fields), so there is nothing to filter on today. Kept as
   * a prop so a caller can pass it without a breaking change if that ever
   * becomes a real constraint. */
  currency?: string;
  label?: string;
  hint?: string;
  required?: boolean;
  /** Exclude one branch id from the options — e.g. a transfer's source
   * branch shouldn't also be selectable as its own destination. */
  exclude?: string | null;
  /** Empty-option label. Default “Select a branch…”. */
  emptyLabel?: string;
}

/**
 * Shared branch <select>, reused by every module whose form references a
 * branch (Cash requests today; Fleet/trip expenses later — see design.md §6).
 * Scoping mirrors the backend: Owner/Admin/HOD/Finance see every branch,
 * everyone else sees only what they're explicitly authorized on.
 */
export function BranchPicker({ value, onChange, onlyAccessible = true, label = "Branch", hint, required, exclude, emptyLabel = "Select a branch…" }: BranchPickerProps) {
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  const base = onlyAccessible && !canViewAll ? "/api/v1/branches/accessible/" : "/api/v1/branches/";
  const { items, loading } = useList<Branch>(`${base}?page_size=100`);

  const options = items
    .filter((b) => b.status === "active")
    .filter((b) => !exclude || b.id !== exclude);

  return (
    <Select
      label={label}
      hint={hint}
      required={required}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      disabled={loading}
    >
      <option value="">{loading ? "Loading branches…" : emptyLabel}</option>
      {options.map((b) => (
        <option key={b.id} value={b.id}>{b.name} ({b.branch_code})</option>
      ))}
    </Select>
  );
}
