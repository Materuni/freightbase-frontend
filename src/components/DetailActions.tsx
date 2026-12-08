"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Spinner } from "@/components/primitives";
import { IconChevronDown, IconMenuList } from "@/components/icons";
import type { DetailActionItem } from "@/lib/detailActions";

interface ActionsMenuProps {
  items: DetailActionItem[];
  disabled?: boolean;
  label?: string;
  /** "sm" for a menu inside a table row. */
  size?: "sm" | "md";
  /** "dots": a small round ⋯ button, for a table row where an Actions
   * button would take a column's worth of room. */
  trigger?: "button" | "dots";
  triggerClassName?: string;
}

const MENU_WIDTH = 224;

/**
 * The "Actions" button and its list. A soft brand-tinted button, so it reads
 * as the place to act without competing with a page's one primary button;
 * the list opens beneath it with one row per action, destructive ones last
 * under a rule, in red.
 *
 * The list is positioned against the window, not the button's parent, so a
 * table's scroll box or a card's rounded corner never cuts it off. Arrow
 * keys move through it, Escape closes it and hands focus back.
 */
export function ActionsMenu({ items, disabled, label = "Actions", size = "md", trigger = "button", triggerClassName }: ActionsMenuProps) {
  const [at, setAt] = useState<{ left: number; top: number; up: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const open = at !== null;

  function close(returnFocus = false) {
    setAt(null);
    if (returnFocus) triggerRef.current?.focus();
  }

  function toggle() {
    if (open) return close();
    const box = triggerRef.current?.getBoundingClientRect();
    if (!box) return;
    const height = items.length * 38 + 20;
    const up = box.bottom + height > window.innerHeight && box.top > height;
    setAt({
      left: Math.max(8, Math.min(box.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8)),
      top: up ? box.top - 6 : box.bottom + 6,
      up,
    });
  }

  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    first?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); close(true); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
      const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
      if (buttons.length === 0) return;
      e.preventDefault();
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1
        : e.key === "ArrowDown" ? (current + 1) % buttons.length : (current - 1 + buttons.length) % buttons.length;
      buttons[next].focus();
    }
    // The list is pinned to where the button was: if the page moves, close it.
    const dismiss = () => close();
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (items.length === 0) return null;

  const ordinary = items.filter((item) => !item.destructive);
  const destructive = items.filter((item) => item.destructive);
  const sizing = size === "sm" ? "gap-1.5 px-2.5 py-1.5 text-xs" : "min-h-10 gap-2 px-3.5 py-2 text-[13px]";

  function row(item: DetailActionItem) {
    return (
      <button
        key={item.id}
        type="button"
        role="menuitem"
        disabled={disabled || item.disabled || item.loading}
        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          item.destructive
            ? "text-error-600 hover:bg-error-50 focus-visible:bg-error-50"
            : "text-ink-600 hover:bg-white hover:text-brand-700 focus-visible:bg-white focus-visible:text-brand-700"
        }`}
        onClick={() => { close(); item.onClick(); }}
      >
        {item.icon && <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-current opacity-70 [&>svg]:h-3.5 [&>svg]:w-3.5" aria-hidden>{item.icon}</span>}
        <span className="min-w-0 flex-1 truncate">{item.loading ? `${item.label}…` : item.label}</span>
      </button>
    );
  }

  return (
    <>
      {trigger === "dots" ? (
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={open ? menuId : undefined}
          aria-label={label}
          title={label}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-50 ${open ? "bg-ink-100 text-ink-800" : ""} ${triggerClassName ?? ""}`}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <circle cx="5" cy="12" r="1.75" /><circle cx="12" cy="12" r="1.75" /><circle cx="19" cy="12" r="1.75" />
          </svg>
        </button>
      ) : (
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        // Thosmamis' Actions chip in the platform's teal (.actions-chip in globals.css).
        className={`actions-chip inline-flex shrink-0 items-center rounded-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-50 ${sizing} ${triggerClassName ?? ""}`}
      >
        <span className={`actions-chip-icon grid shrink-0 place-items-center rounded-md ${size === "sm" ? "h-4 w-4" : "h-5 w-5"}`} aria-hidden>
          <IconMenuList className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
        </span>
        {label}
        <IconChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      )}
      {at && typeof document !== "undefined" && createPortal(
        <>
          <button type="button" tabIndex={-1} className="fixed inset-0 z-40 cursor-default" aria-label="Close menu" onClick={() => close()} />
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            style={{ left: at.left, top: at.top, width: MENU_WIDTH }}
            className={`fixed z-50 space-y-0.5 rounded-2xl border border-brand-200/90 bg-brand-50 p-2 shadow-lg ${at.up ? "-translate-y-full" : ""}`}
          >
            {ordinary.map(row)}
            {ordinary.length > 0 && destructive.length > 0 && <div className="my-1.5 border-t border-brand-200/70" role="separator" />}
            {destructive.map(row)}
          </div>
        </>,
        document.body,
      )}
    </>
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
