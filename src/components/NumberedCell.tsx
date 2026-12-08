import type { ReactNode } from "react";
import Link from "next/link";
import { formatClientName } from "@/lib/textFormatting";

/**
 * The first cell of a numbered list (clearance files, trips): the number on
 * one line and the client beneath it, so every row has the same shape
 * whatever the client name's length. The client has no column of its own.
 */
export function NumberedCell({
  href, number, client, icon,
}: {
  href: string;
  /** As the API gives it, e.g. "406/2026" or "001/2026". */
  number: string | null | undefined;
  client?: string | null;
  icon?: ReactNode;
}) {
  const clientLabel = formatClientName(client) || client || "";
  return (
    <div className="flex min-w-0 items-center gap-3">
      {icon && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 [&>svg]:h-4 [&>svg]:w-4" aria-hidden>
          {icon}
        </span>
      )}
      <div className="min-w-0 max-w-[220px]">
        <Link
          href={href}
          className="block truncate text-sm font-semibold tabular-nums text-ink-900 hover:text-brand-600"
          title={clientLabel ? `${number ?? ""} · ${clientLabel}` : number ?? undefined}
        >
          {number || "—"}
        </Link>
        {clientLabel && (
          <span className="block truncate text-xs text-ink-500" title={clientLabel}>{clientLabel}</span>
        )}
      </div>
    </div>
  );
}
