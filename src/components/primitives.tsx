"use client";
import type { ButtonHTMLAttributes, ChangeEvent, InputHTMLAttributes, KeyboardEvent as ReactKeyboardEvent, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatDisplayLabel } from "@/lib/textFormatting";
import { DatePicker } from "@/components/form/DatePicker";
import { IconCheck, IconChevronDown, IconPlus } from "@/components/icons";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({
  variant = "primary", className = "", loading = false, loadingLabel, disabled, children, type, plus = false, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "cta" | "secondary" | "ghost" | "subtle" | "danger";
  loading?: boolean;
  /** A create button ("Create File", "New client"): a plus icon in a small
   * tile before the label, like the top bar's Quick actions. A label written
   * as "+ Something" gets the same, without the "+". */
  plus?: boolean;
  /** Shown with the spinner while `loading`. Defaults to Submitting… / Processing…. */
  loadingLabel?: string;
}) {
  const base = "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition outline-none [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:cursor-not-allowed disabled:opacity-50";
  // CTA hierarchy (doc §25A): `cta` is the orange conversion action,
  // `primary` the deep-teal workhorse, `secondary` the teal outline.
  // Note `cta` uses dark ink on orange — white on #FF7C46 is 2.55:1 and
  // fails WCAG AA, while ink-900 on it is 6.1:1.
  const variants = {
    // The platform's primary colour, the same teal gradient as the top bar's Quick actions.
    primary: "brand-gradient text-white shadow-sm hover:-translate-y-px hover:shadow-[0_6px_16px_rgba(16,75,89,0.28)] active:translate-y-0 disabled:hover:translate-y-0",
    cta: "btn-cta font-bold hover:brightness-100",
    secondary: "border border-ink-200 bg-white text-ink-700 shadow-sm hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700",
    ghost: "bg-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-800",
    subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    danger: "bg-error-600 text-white shadow-sm hover:bg-error-700",
  } as const;
  const busyLabel = loadingLabel ?? (type === "submit" ? "Submitting…" : "Processing…");
  const plusLabel = typeof children === "string" && /^\+\s*\S/.test(children);
  const isCreate = plus || plusLabel;
  const content = plusLabel ? String(children).replace(/^\+\s*/, "") : children;
  // On a filled button the tile is a lighter square of the button's colour; on a light one, brand-tinted.
  const tile = variant === "primary" || variant === "cta" || variant === "danger" ? "bg-white/15" : "bg-brand-100 text-brand-700";
  return (
    <button type={type} className={`${base} ${variants[variant]} ${isCreate ? "group pl-3" : ""} ${className}`} disabled={disabled || loading} {...props}>
      {loading ? (
        <>
          <Spinner className="h-4 w-4" />
          {busyLabel}
        </>
      ) : (
        <>
          {isCreate && (
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md ${tile}`} aria-hidden>
              <IconPlus className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" />
            </span>
          )}
          {content}
        </>
      )}
    </button>
  );
}

function PageLoaderMark() {
  return (
    <svg className="page-loader-mark" viewBox="0 0 240 96" fill="none" aria-hidden>
      <rect className="page-loader-hull" x="88" y="20" width="64" height="56" rx="2" />
      <line className="page-loader-rib" x1="96" y1="36" x2="144" y2="36" />
      <line className="page-loader-rib" x1="96" y1="50" x2="144" y2="50" />
      <line className="page-loader-rib" x1="96" y1="64" x2="144" y2="64" />
      <g className="page-loader-door page-loader-door-left">
        <rect x="56" y="22" width="32" height="52" rx="1.5" />
        <line x1="64" y1="30" x2="64" y2="66" />
        <rect x="80" y="42" width="5" height="10" rx="0.5" />
      </g>
      <g className="page-loader-door page-loader-door-right">
        <rect x="152" y="22" width="32" height="52" rx="1.5" />
        <line x1="176" y1="30" x2="176" y2="66" />
        <rect x="155" y="42" width="5" height="10" rx="0.5" />
      </g>
    </svg>
  );
}

/** Centered logistics mark for a page or detail pane waiting on its first fetch. */
export function PageLoader({ label = "Loading…", fill = true }: { label?: string; fill?: boolean }) {
  return (
    <div className={`flex w-full flex-col items-center justify-center gap-3 ${fill ? "min-h-[calc(100dvh-12rem)]" : ""}`}>
      <PageLoaderMark />
      <p className="text-sm text-ink-400">{label}</p>
    </div>
  );
}

/** Placeholder rows matching the ResourcePage table skeleton. */
export function TableSkeletonRows({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={`skeleton-${i}`} className="border-b border-ink-100 last:border-0">
      {Array.from({ length: columns }).map((_, j) => (
        <td key={j} className="px-4 py-3">
          <div className="h-4 w-full max-w-32 animate-pulse rounded bg-ink-100" />
        </td>
      ))}
    </tr>
  ));
}

/** Small pill button for a table row action — replaces the ad-hoc
 * `<button className="rounded-lg bg-brand-50 px-3 py-1.5...">` markup that
 * used to be copy-pasted per page/module. */
export function RowActionButton({ tone = "brand", className = "", children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "brand" | "error" | "ink" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    error: "bg-error-50 text-error-700 hover:bg-error-100",
    ink: "bg-ink-100 text-ink-600 hover:bg-ink-200",
  } as const;
  return (
    <button
      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const fieldBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium text-ink-800 shadow-sm outline-none transition placeholder:font-normal placeholder:text-ink-400 focus:ring-4";
const fieldOk = "border-[var(--color-field-border)] focus:border-brand-600 focus:ring-brand-600/15";
const fieldErr = "border-error-500 focus:border-error-600 focus:ring-error-500/15";

export function Field({ label, hint, error, className = "", dense = false, type, id, value, onChange, disabled, required, min, max, placeholder, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string; dense?: boolean }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  if (type === "date") {
    return (
      <DatePicker
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        className={className}
        value={value == null ? "" : String(value)}
        disabled={disabled}
        required={required}
        placeholder={typeof placeholder === "string" ? placeholder : "YYYY-MM-DD"}
        minDate={typeof min === "string" ? min : undefined}
        maxDate={typeof max === "string" ? max : undefined}
        onValueChange={(next) => {
          onChange?.({ target: { value: next } } as ChangeEvent<HTMLInputElement>);
        }}
      />
    );
  }
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <input
        id={fieldId}
        type={type}
        className={`${fieldBase} ${dense ? "!px-2 !py-1.5" : ""} ${error ? fieldErr : fieldOk} ${className}`}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        min={min}
        max={max}
        placeholder={placeholder}
        {...props}
      />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextArea({ label, hint, error, className = "", dense = false, ...props }:
  TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: string; error?: string; dense?: boolean }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <textarea className={`${fieldBase} resize-none ${dense ? "!px-2 !py-1.5" : ""} ${error ? fieldErr : fieldOk} ${className}`} rows={3} {...props} />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </label>
  );
}

interface SelectOption {
  value: string;
  /** Original `<option>` children, so rendering matches what the caller wrote. */
  node: ReactNode;
  /** Flattened text — used by the trigger, typeahead and the hidden native select. */
  text: string;
  disabled?: boolean;
  group?: string;
}

function optionText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(optionText).join("");
  if (isValidElement(node)) return optionText((node.props as { children?: ReactNode }).children);
  return "";
}

/** Flattens `<option>` / `<optgroup>` children — including the fragments and
 * arrays that `{items.map(…)}` produces — into a plain option list. */
function collectOptions(children: ReactNode, out: SelectOption[] = [], group?: string): SelectOption[] {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const props = child.props as { children?: ReactNode; value?: string | number; disabled?: boolean; label?: string };
    if (child.type === "optgroup") {
      collectOptions(props.children, out, props.label);
    } else if (child.type === "option") {
      const text = optionText(props.children);
      out.push({ value: props.value != null ? String(props.value) : text, node: props.children ?? text, text, disabled: props.disabled, group });
    } else if (props.children) {
      collectOptions(props.children, out, group);
    }
  });
  return out;
}

const DROPDOWN_MAX_HEIGHT = 264;

/** `useLayoutEffect` that stays quiet during Next's server render. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Drop-in replacement for a native `<select>`: same `value` / `onChange` /
 * `<option>` children API, but the open menu is our own panel rather than the
 * OS popup, so it matches the rest of the app in both themes.
 *
 * The panel is portalled and positioned `fixed` so it is never clipped by a
 * modal's scroll container, and a visually hidden native select is kept in the
 * DOM so `required`, form submission and autofill still behave natively.
 */
export function Select({ label, hint, error, children, className = "", dense = false, placeholder = "Select…", value, onChange, disabled, required, id, "aria-label": ariaLabel, ...props }:
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "placeholder"> & { label?: string; hint?: string; error?: string; dense?: boolean; placeholder?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const listId = `${fieldId}-listbox`;
  const labelId = `${fieldId}-label`;

  const options = useMemo(() => collectOptions(children), [children]);
  const current = value == null ? "" : String(value);
  const selected = options.find((o) => o.value === current);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ query: "", at: 0 });

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 6;
    const below = window.innerHeight - r.bottom - gap - 8;
    const above = r.top - gap - 8;
    const openUp = below < Math.min(DROPDOWN_MAX_HEIGHT, above);
    const maxHeight = Math.max(120, Math.min(DROPDOWN_MAX_HEIGHT, openUp ? above : below));
    // Opening upward, pin the list's bottom edge to the field: a short list
    // (3 options) must sit on the field, not float a full max-height above it.
    setPos(openUp
      ? { left: r.left, width: r.width, maxHeight, bottom: window.innerHeight - r.top + gap }
      : { left: r.left, width: r.width, maxHeight, top: r.bottom + gap });
  }, []);

  useIsoLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    }
    // Capture phase so the panel follows a scroll inside a modal, not just the window.
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("mousedown", onDocMouseDown);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("mousedown", onDocMouseDown);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function emit(next: string) {
    onChange?.({ target: { value: next }, currentTarget: { value: next } } as ChangeEvent<HTMLSelectElement>);
  }

  function pick(index: number) {
    const opt = options[index];
    if (!opt || opt.disabled) return;
    setOpen(false);
    triggerRef.current?.focus();
    if (opt.value !== current) emit(opt.value);
  }

  function openPanel(from = options.findIndex((o) => o.value === current)) {
    setActiveIndex(from >= 0 ? from : options.findIndex((o) => !o.disabled));
    setOpen(true);
  }

  function step(delta: number) {
    if (options.length === 0) return;
    let i = activeIndex;
    for (let n = 0; n < options.length; n++) {
      i = (i + delta + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActiveIndex(i);
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); step(1); return;
      case "ArrowUp": e.preventDefault(); step(-1); return;
      case "Home": e.preventDefault(); setActiveIndex(options.findIndex((o) => !o.disabled)); return;
      case "End": e.preventDefault(); setActiveIndex(options.length - 1); return;
      // Stop here so Escape closes the menu without also closing a host modal.
      case "Escape": e.preventDefault(); e.stopPropagation(); setOpen(false); return;
      case "Enter":
      case " ": e.preventDefault(); pick(activeIndex); return;
      case "Tab": setOpen(false); return;
      default: break;
    }
    if (e.key.length === 1) {
      const now = Date.now();
      typeahead.current = { query: (now - typeahead.current.at < 700 ? typeahead.current.query : "") + e.key.toLowerCase(), at: now };
      const match = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(typeahead.current.query));
      if (match >= 0) setActiveIndex(match);
    }
  }

  const chrome = `${dense ? "px-2 py-1.5" : "px-3.5 py-2.5"} ${className.split(/\s+/).some((c) => /^w-/.test(c)) ? "" : "w-full"}`;
  const triggerClass = `flex cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white text-left text-sm font-medium text-ink-800 shadow-sm outline-none transition focus:ring-4 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400 ${chrome} ${error ? fieldErr : fieldOk} ${className}`;

  return (
    <div className="block">
      {label && <span id={labelId} className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          id={fieldId}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-labelledby={label ? labelId : undefined}
          aria-label={ariaLabel}
          disabled={disabled}
          onClick={() => (open ? setOpen(false) : openPanel())}
          onKeyDown={onKeyDown}
          className={triggerClass}
        >
          <span className={`truncate ${selected && selected.value !== "" ? "" : "font-normal text-ink-400"}`}>
            {selected ? selected.node : placeholder}
          </span>
          <IconChevronDown className={`h-4 w-4 shrink-0 text-ink-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {/* Kept for native form semantics: `required`, submission and autofill. */}
        <select
          {...props}
          tabIndex={-1}
          aria-hidden
          required={required}
          disabled={disabled}
          value={current}
          onChange={(e) => emit(e.target.value)}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        >
          {!selected && <option value={current} />}
          {options.map((o, i) => <option key={`${o.value}-${i}`} value={o.value}>{o.text}</option>)}
        </select>
      </div>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}

      {open && !disabled && pos && typeof document !== "undefined" && createPortal(
        <div
          ref={panelRef}
          id={listId}
          role="listbox"
          aria-labelledby={label ? labelId : undefined}
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed z-[300] overflow-y-auto overscroll-contain rounded-xl border border-ink-200 bg-white py-1 shadow-lift"
        >
          {options.length === 0 && <div className="px-3.5 py-2.5 text-sm text-ink-400">No options</div>}
          {options.map((o, i) => {
            const isSelected = o.value === current;
            const heading = o.group && o.group !== options[i - 1]?.group
              ? <div key={`${o.group}-h`} className="px-3.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-400">{o.group}</div>
              : null;
            return (
              <div key={`${o.value}-${i}`}>
                {heading}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={o.disabled || undefined}
                  data-active={i === activeIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => !o.disabled && setActiveIndex(i)}
                  onClick={() => pick(i)}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-sm ${
                    o.disabled ? "cursor-not-allowed text-ink-300"
                      : i === activeIndex ? "bg-brand-50 text-brand-800"
                      : isSelected ? "font-semibold text-ink-800" : "text-ink-700"
                  }`}
                >
                  <span className={`truncate ${o.value === "" ? "text-ink-400" : ""}`}>{o.node}</span>
                  {isSelected && <IconCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />}
                </div>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Shared box/dot chrome for Checkbox and Radio — the native control is kept
 * for semantics and keyboard behaviour, made transparent on top of our own
 * mark, and drives every visual state through `peer-*` variants. */
const controlInput = "peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed";
const controlBox =
  "pointer-events-none absolute inset-0 border-2 border-ink-300 bg-white transition peer-hover:border-brand-400 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-indeterminate:border-brand-600 peer-indeterminate:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-600/25 peer-disabled:border-ink-200 peer-disabled:bg-ink-100";

function ControlLabel({ label, hint, children, disabled, className = "" }:
  { label?: ReactNode; hint?: ReactNode; children: ReactNode; disabled?: boolean; className?: string }) {
  // `inline-flex` suits a bare checkbox in a table cell; a caller stacking them
  // in a `space-y-*` list passes `flex`, which must not collide with our default.
  const display = /(^|\s)(flex|grid|block)(\s|$)/.test(className) ? "" : "inline-flex";
  return (
    <label className={`${display} items-start gap-2.5 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${className}`}>
      {children}
      {label != null && (
        <span className="text-sm text-ink-800">
          {label}
          {hint != null && <span className="mt-0.5 block text-xs font-normal text-ink-500">{hint}</span>}
        </span>
      )}
    </label>
  );
}

/** Checkbox with our own mark instead of the OS one. `indeterminate` drives the
 * native property (and the dash) for "some rows selected" headers. */
export function Checkbox({ label, hint, indeterminate, className = "", disabled, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; hint?: ReactNode; indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <ControlLabel label={label} hint={hint} disabled={disabled} className={className}>
      <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <input ref={ref} type="checkbox" disabled={disabled} className={controlInput} {...props} />
        <span aria-hidden className={`${controlBox} rounded-md`} />
        <IconCheck aria-hidden className="pointer-events-none relative h-3 w-3 text-white opacity-0 transition peer-checked:opacity-100 peer-indeterminate:opacity-0 [stroke-width:3.5]" />
        <span aria-hidden className="pointer-events-none relative hidden h-0.5 w-2.5 rounded-full bg-white peer-indeterminate:block" />
      </span>
    </ControlLabel>
  );
}

/** Radio with our own dot — same chrome as Checkbox so a form reads as one set. */
export function Radio({ label, hint, className = "", disabled, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; hint?: ReactNode }) {
  return (
    <ControlLabel label={label} hint={hint} disabled={disabled} className={className}>
      <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <input type="radio" disabled={disabled} className={controlInput} {...props} />
        <span aria-hidden className={`${controlBox} rounded-full`} />
        <span aria-hidden className="pointer-events-none relative h-1.5 w-1.5 scale-0 rounded-full bg-white transition peer-checked:scale-100" />
      </span>
    </ControlLabel>
  );
}

/** File picker with our own button and filename row — the native input is kept
 * (visually hidden) so the OS file dialog, `accept` and keyboard access all
 * still work. Controlled: pass `file` back as `null` to clear it. */
export function FileInput({ label, hint, error, file, onFileChange, buttonLabel = "Choose file", className = "", disabled, id, ...props }:
  Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> & {
    label?: string; hint?: string; error?: string; file: File | null;
    onFileChange: (file: File | null) => void; buttonLabel?: string;
  }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // The parent clearing `file` must also clear the native input, or picking
    // the same file again would not fire a change event.
    if (!file && ref.current) ref.current.value = "";
  }, [file]);
  return (
    <div className={className}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <div className={`flex items-center gap-3 rounded-xl border bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition focus-within:ring-4 ${error ? fieldErr : fieldOk} ${disabled ? "opacity-60" : ""}`}>
        <input ref={ref} id={fieldId} type="file" disabled={disabled} className="sr-only"
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)} {...props} />
        <label htmlFor={fieldId}
          className={`shrink-0 rounded-md bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition ${disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-brand-100"}`}>
          {buttonLabel}
        </label>
        <span className={`min-w-0 flex-1 truncate text-sm ${file ? "font-medium text-ink-800" : "text-ink-400"}`}>
          {file ? file.name : "No file selected"}
        </span>
        {file && !disabled && (
          <button type="button" onClick={() => onFileChange(null)} aria-label={`Remove ${file.name}`}
            className="shrink-0 cursor-pointer text-sm text-ink-400 transition hover:text-error-600">✕</button>
        )}
      </div>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card shadow-card ${className}`}>{children}</div>;
}

/** Small labelled key/value block reused in detail-page summary grids
 * (request/branch/trip detail headers) — pulled out so every module's
 * detail page renders these identically instead of hand-rolling the
 * `<div className="text-xs text-ink-400">…` pair per field each time. */
export function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-ink-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-ink-800">{children}</div>
    </div>
  );
}

/** Circular initials avatar for a username — reused wherever a person is
 * referenced in a table row or detail header (requester, approver, payer). */
export function Avatar({ name, size = "sm" }: { name: string; size?: "sm" | "md" }) {
  const initials = (name || "?").trim().slice(0, 2).toUpperCase();
  const cls = size === "md" ? "h-9 w-9 text-sm" : "h-7 w-7 text-[11px]";
  return (
    <span className={`grid ${cls} shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700`}>
      {initials}
    </span>
  );
}

/** Small inline tag for a boolean classification flag on a row (e.g. a cash
 * request's Office/File/Trip/IOU flags) — deliberately quieter than Badge,
 * which is reserved for the row's primary status. */
export function Tag({ children, tone = "ink" }: { children: ReactNode; tone?: "ink" | "brand" | "warning" }) {
  const tones = {
    ink: "bg-ink-100 text-ink-600",
    brand: "bg-brand-50 text-brand-700",
    warning: "bg-warning-50 text-warning-700",
  } as const;
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

const TONES: Record<string, { cls: string; dot: string }> = {
  // success
  active: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  paid: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  available: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  completed: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  released: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  exited: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  approved: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  closed: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  issued: { cls: "bg-success-50 text-success-700", dot: "bg-success-500" },
  // neutral
  draft: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  planned: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  opened: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  not_paid: { cls: "bg-ink-100 text-ink-600", dot: "bg-ink-400" },
  // brand / in progress
  in_transit: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  on_trip: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  sent: { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  // error
  overdue: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  cancelled: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  rejected: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  past_due: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  failed: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  suspended: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  inactive: { cls: "bg-error-50 text-error-700", dot: "bg-error-500" },
  // warning
  requested: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  pending: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  invited: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  high: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  urgent: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  trialing: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  limited: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  partially_paid: { cls: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
};
export function Badge({ value }: { value: string }) {
  const tone = TONES[value] ?? { cls: "bg-brand-50 text-brand-700", dot: "bg-brand-500" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${tone.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {formatDisplayLabel(value) || String(value).replace(/_/g, " ")}
    </span>
  );
}
