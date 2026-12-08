import type { ReactNode } from "react";

export interface DetailActionItem {
  id: string;
  label: string;
  /** Small icon shown before the label in the Actions list. */
  icon?: ReactNode;
  shortLabel?: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  loading?: boolean;
}

export type DetailActionDef = DetailActionItem & {
  when: boolean;
  /** Lower number wins the single primary slot (approval-style pages). */
  primaryPriority?: number;
};

export interface ResolvedDetailActions {
  primary: DetailActionItem[];
  overflow: DetailActionItem[];
  hasAny: boolean;
}

/** Approval-style detail pages: one primary action by priority; everything else overflows. */
export function resolveSinglePrimaryActions(defs: DetailActionDef[]): ResolvedDetailActions {
  const visible = defs.filter((d) => d.when);
  const primaryCandidates = visible
    .filter((d) => d.primaryPriority !== undefined)
    .sort((a, b) => a.primaryPriority! - b.primaryPriority!);

  const primary = primaryCandidates.length > 0 ? [stripDef(primaryCandidates[0])] : [];
  const primaryId = primary[0]?.id;

  const overflow = visible
    .filter((d) => d.id !== primaryId)
    .map(stripDef);

  return { primary, overflow, hasAny: visible.length > 0 };
}

function stripDef({ when: _when, primaryPriority: _priority, ...item }: DetailActionDef): DetailActionItem {
  return item;
}
