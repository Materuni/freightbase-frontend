import type { ReactNode } from "react";

/** The band at the top of a list card: classes shared with pages that lay
 * the header out by hand. */
export const LIST_CARD_HEADER = "flex flex-col justify-between gap-4 border-b border-ink-200 px-5 py-4 sm:flex-row sm:items-center";
export const LIST_CARD_TITLE = "flex items-center gap-2 text-lg font-semibold text-ink-900";
export const LIST_CARD_SUBTITLE = "text-sm text-ink-500";

/**
 * A list page's title, one-line description and buttons, as the first thing
 * inside the list's card — above its search, tabs and table — the way
 * Thosmamis's lists read. The title is still the page's <h1>.
 */
export function ListCardHeader({ title, subtitle, icon, actions, as: Heading = "h1" }: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  /** "h2" when the page already has its own <h1> above (several lists on one page). */
  as?: "h1" | "h2";
}) {
  return (
    <div className={LIST_CARD_HEADER}>
      <div className="min-w-0">
        <Heading className={LIST_CARD_TITLE}>
          {icon && <span className="shrink-0 text-brand-500">{icon}</span>}
          {title}
        </Heading>
        {subtitle && <p className={LIST_CARD_SUBTITLE}>{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
