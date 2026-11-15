"use client";
import { useEffect, useId, useRef } from "react";
import flatpickr from "flatpickr";
import type { Instance as FlatpickrInstance } from "flatpickr/dist/types/instance";
import { IconCalendar } from "@/components/icons";

const triggerClass =
  "h-[42px] w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-10 text-sm font-medium text-ink-800 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400";
const triggerOk = "border-ink-200";
const triggerErr = "border-error-400 focus:border-error-500 focus:ring-error-500/10";

export function DatePicker({
  id,
  label,
  value = "",
  onValueChange,
  placeholder = "YYYY-MM-DD",
  error,
  hint,
  disabled,
  required,
  minDate,
  maxDate,
  className = "",
}: {
  id?: string;
  label?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  minDate?: string;
  maxDate?: string;
  className?: string;
}) {
  const autoId = useId();
  const inputId = (id ?? autoId).replace(/:/g, "");
  const instanceRef = useRef<FlatpickrInstance | null>(null);
  const onValueChangeRef = useRef(onValueChange);

  useEffect(() => {
    onValueChangeRef.current = onValueChange;
  }, [onValueChange]);

  useEffect(() => {
    const el = document.getElementById(inputId);
    if (!el || disabled) return;

    let frame = 0;
    let lastTop = NaN;
    let lastLeft = NaN;
    const fp = flatpickr(el, {
      dateFormat: "Y-m-d",
      defaultDate: value || undefined,
      minDate: minDate || undefined,
      maxDate: maxDate || undefined,
      allowInput: true,
      appendTo: document.body,
      // Above the field when there is no room below (the end of a form or a window).
      position: "auto left",
      onChange: (_dates, dateStr) => {
        onValueChangeRef.current?.(dateStr || "");
      },
      onOpen: () => {
        cancelAnimationFrame(frame);
        lastTop = NaN;
        frame = requestAnimationFrame(follow);
      },
      onClose: () => cancelAnimationFrame(frame),
    });

    // The calendar lives on <body> while the page scrolls inside its own panel
    // (and forms inside windows): every frame while it is open, keep it against
    // its field -- whatever moved the field -- and close it once the field has
    // left the screen.
    function follow() {
      const inst = instanceRef.current as (FlatpickrInstance & { _positionCalendar?: () => void }) | null;
      if (!inst?.isOpen) return;
      const box = inst.input.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) { inst.close(); return; }
      if (box.top !== lastTop || box.left !== lastLeft) {
        lastTop = box.top;
        lastLeft = box.left;
        inst._positionCalendar?.();
      }
      frame = requestAnimationFrame(follow);
    }

    instanceRef.current = Array.isArray(fp) ? fp[0] : fp;
    return () => {
      cancelAnimationFrame(frame);
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [inputId, disabled, minDate, maxDate]);

  useEffect(() => {
    const fp = instanceRef.current;
    if (!fp) return;
    if (!value) {
      fp.clear(false);
      return;
    }
    if (fp.input.value !== value) fp.setDate(value, false);
  }, [value]);

  return (
    <div className="block">
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          id={inputId}
          type="text"
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          {...(disabled ? { value } : {})}
          className={`${triggerClass} ${error ? triggerErr : triggerOk} ${className}`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400">
          <IconCalendar className="h-4 w-4" />
        </span>
      </div>
      {error ? (
        <span className="mt-1 block text-xs font-medium text-error-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-400">{hint}</span>
      ) : null}
    </div>
  );
}
