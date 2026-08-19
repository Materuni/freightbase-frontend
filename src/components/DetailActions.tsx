"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@/components/primitives";
import type { DetailActionItem } from "@/lib/detailActions";

const menuItemBase =
  "block w-full px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50";

interface ActionsMenuProps {
  items: DetailActionItem[];
  disabled?: boolean;
  label?: string;
  triggerClassName?: string;
}

export function ActionsMenu({ items, disabled, label = "Actions", triggerClassName }: ActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="relative" ref={rootRef}>
      <Button
        variant="ghost"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`border border-ink-200 ${triggerClassName ?? ""}`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {label} ▾
      </Button>
      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-10"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 z-20 mt-1 min-w-[13rem] max-w-[min(100vw-2rem,20rem)] rounded-xl border border-ink-200 bg-white py-1 shadow-lg"
          >
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={disabled || item.disabled || item.loading}
                className={`${menuItemBase} ${
                  item.destructive
                    ? "text-error-700 hover:bg-error-50"
                    : "text-ink-700 hover:bg-ink-50"
                }`}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                {item.loading ? `${item.label}…` : item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

interface DetailActionsProps {
  primary?: DetailActionItem[];
  overflow?: DetailActionItem[];
  disabled?: boolean;
  loading?: boolean;
  emptyLabel?: string;
  actionsLabel?: string;
}

export function DetailActions({
  primary = [],
  overflow = [],
  disabled,
  loading,
  emptyLabel = "No actions available",
  actionsLabel = "Actions",
}: DetailActionsProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-end py-2">
        <Spinner className="h-5 w-5 text-brand-500" />
      </div>
    );
  }

  const hasAny = primary.length > 0 || overflow.length > 0;
  if (!hasAny) {
    return <span className="py-2 text-sm text-ink-400">{emptyLabel}</span>;
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      {primary.map((item) => (
        <Button
          key={item.id}
          variant={item.destructive ? "danger" : "primary"}
          disabled={disabled || item.disabled}
          loading={item.loading}
          onClick={item.onClick}
          className="shrink-0"
        >
          <span className="hidden sm:inline">{item.label}</span>
          <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
        </Button>
      ))}
      <ActionsMenu items={overflow} disabled={disabled} label={actionsLabel} />
    </div>
  );
}
