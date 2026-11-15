"use client";
import { useId, useRef, useState } from "react";
import { IconTruck } from "@/components/icons";

/**
 * The Trucks cell of the trips list: the truck icon and how many, nothing
 * else. Hovering or focusing it lists the trucks. The card is positioned
 * against the window, so the table's scroll box never cuts it off.
 */
export function TruckCount({ count, names }: { count: number; names?: string[] }) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const list = names ?? [];

  function show() {
    const box = anchor.current?.getBoundingClientRect();
    if (box) setAt({ left: box.left + box.width / 2, top: box.top });
  }

  return (
    <>
      <button
        ref={anchor} type="button" aria-describedby={at ? id : undefined}
        aria-label={`${count} ${count === 1 ? "truck" : "trucks"}`}
        onMouseEnter={show} onMouseLeave={() => setAt(null)} onFocus={show} onBlur={() => setAt(null)}
        className="inline-flex cursor-default items-center gap-1.5 rounded text-sm font-medium tabular-nums text-ink-800 outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
      >
        <IconTruck className="h-4 w-4 shrink-0 text-ink-400" />
        {count}
      </button>
      {at && (
        <div
          id={id} role="tooltip" style={{ left: at.left, top: at.top - 8 }}
          className="pointer-events-none fixed z-50 min-w-[150px] max-w-[280px] -translate-x-1/2 -translate-y-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs text-ink-700 shadow-lg"
        >
          <p className="mb-1 font-semibold text-ink-900">Trucks on this trip</p>
          {list.length > 0 ? (
            <ul className="space-y-0.5">
              {list.slice(0, 12).map((name, i) => <li key={`${name}-${i}`}>• {name}</li>)}
              {list.length > 12 && <li className="text-ink-400">and {list.length - 12} more</li>}
            </ul>
          ) : (
            <p className="text-ink-500">No trucks assigned</p>
          )}
        </div>
      )}
    </>
  );
}
