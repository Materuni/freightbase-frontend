"use client";
import { useState, type ReactNode } from "react";

export interface DetailTab {
  key: string;
  label: string;
  /** Pre-built content — all tabs using this mount immediately when the parent renders. */
  content?: ReactNode;
  /** Lazy factory — only the active tab is mounted. Prefer for heavy tab panels. */
  render?: () => ReactNode;
  /** Hide the tab entirely for a role that shouldn't see it (e.g. a
   * pending-approvals tab visible to Head-of-Finance archetype only). */
  hidden?: boolean;
}

/**
 * Generic tabbed detail-page shell — first instance of the "next tier of
 * shared primitives" called out in the program README. Reuse for any future
 * module's detail page (Module 4's vehicle/trip detail is the next obvious
 * candidate) instead of hand-rolling tab state per module.
 */
export function DetailTabs({
  tabs, defaultTab, activeTab: controlledActive, onTabChange,
}: {
  tabs: DetailTab[];
  defaultTab?: string;
  activeTab?: string;
  onTabChange?: (key: string) => void;
}) {
  const visible = tabs.filter((t) => !t.hidden);
  const [internalActive, setInternalActive] = useState(defaultTab ?? visible[0]?.key);
  const active = controlledActive ?? internalActive;
  const setActive = (key: string) => {
    onTabChange?.(key);
    if (controlledActive === undefined) setInternalActive(key);
  };
  const activeTab = visible.find((t) => t.key === active) ?? visible[0];

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-1 border-b border-ink-200 pb-px">
        {visible.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-semibold transition ${
              activeTab?.key === t.key
                ? "border border-b-white border-ink-200 bg-white text-brand-700 shadow-sm -mb-px"
                : "border border-transparent text-ink-500 hover:bg-ink-50 hover:text-ink-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {activeTab?.render ? activeTab.render() : activeTab?.content}
    </div>
  );
}
