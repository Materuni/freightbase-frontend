"use client";
import { useEffect, useId, useRef, useState } from "react";
import flatpickr from "flatpickr";
import type { Instance as FlatpickrInstance } from "flatpickr/dist/types/instance";
import { IconCalendar } from "@/components/icons";
import { formatYmd, formatYmdRange, parseYmd } from "@/lib/dates";

export type DateRangeValue = { start: string; end: string };
export type DateRangePreset = "today" | "thisWeek" | "thisMonth" | "lastMonth" | "custom";

const triggerClass =
  "h-[42px] w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 pr-10 text-left text-sm font-medium text-ink-800 shadow-sm outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400";

function getPresetRange(preset: DateRangePreset): DateRangeValue {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = formatYmd(today);

  switch (preset) {
    case "today":
      return { start: end, end };
    case "thisWeek": {
      const day = today.getDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      const start = new Date(today);
      start.setDate(today.getDate() - diffToMonday);
      return { start: formatYmd(start), end };
    }
    case "thisMonth": {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { start: formatYmd(start), end };
    }
    case "lastMonth": {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const last = new Date(today.getFullYear(), today.getMonth(), 0);
      return { start: formatYmd(start), end: formatYmd(last) };
    }
    default:
      return { start: "", end: "" };
  }
}

export function DateRangeSelector({
  id,
  label,
  start = "",
  end = "",
  onChange,
  placeholder = "Select date range",
  disabled,
  className = "",
}: {
  id?: string;
  label?: string;
  start?: string;
  end?: string;
  onChange?: (range: DateRangeValue) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const autoId = useId();
  const inputId = (id ?? autoId).replace(/:/g, "");
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<DateRangePreset | null>(null);
  const [range, setRange] = useState<DateRangeValue>({ start, end });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const calendarHostRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<FlatpickrInstance | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    setRange({ start: start ?? "", end: end ?? "" });
  }, [start, end]);

  useEffect(() => {
    if (!open || disabled) return;
    const host = calendarHostRef.current;
    if (!host) return;

    const defaultDates = [
      parseYmd(range.start),
      parseYmd(range.end),
    ].filter((d): d is Date => d != null);

    const instance = flatpickr(host, {
      mode: "range",
      dateFormat: "Y-m-d",
      inline: true,
      monthSelectorType: "static",
      defaultDate: defaultDates.length ? defaultDates : undefined,
      onChange: (selectedDates) => {
        if (selectedDates.length === 2) {
          const next = { start: formatYmd(selectedDates[0]), end: formatYmd(selectedDates[1]) };
          setRange(next);
          setPreset("custom");
          onChangeRef.current?.(next);
        } else if (selectedDates.length === 0) {
          const next = { start: "", end: "" };
          setRange(next);
          setPreset(null);
          onChangeRef.current?.(next);
        }
      },
    });

    instanceRef.current = instance;
    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [open, disabled, inputId]);

  function closePanel() {
    const fp = instanceRef.current;
    if (fp?.selectedDates.length === 1) {
      const day = formatYmd(fp.selectedDates[0]);
      emit({ start: day, end: day });
      setPreset("custom");
    }
    setOpen(false);
  }

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".flatpickr-calendar")) return;
      if (!containerRef.current?.contains(target as Node)) closePanel();
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, []);

  function emit(next: DateRangeValue) {
    setRange(next);
    onChangeRef.current?.(next);
  }

  function handlePreset(next: DateRangePreset) {
    const value = getPresetRange(next);
    setPreset(next);
    emit(value);
    if (instanceRef.current && value.start && value.end) {
      const startDate = parseYmd(value.start);
      const endDate = parseYmd(value.end);
      if (startDate && endDate) instanceRef.current.setDate([startDate, endDate], false);
    }
    setOpen(false);
  }

  function clear(event: React.MouseEvent) {
    event.stopPropagation();
    setPreset(null);
    emit({ start: "", end: "" });
    instanceRef.current?.clear();
    setOpen(false);
  }

  const display = formatYmdRange(range.start, range.end, placeholder);
  const hasValue = Boolean(range.start || range.end);
  const presets: { value: DateRangePreset; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "thisWeek", label: "This week" },
    { value: "thisMonth", label: "This month" },
    { value: "lastMonth", label: "Last month" },
  ];

  return (
    <div className={`min-w-0 ${open ? "relative z-40" : ""} ${className}`} ref={containerRef}>
      {label ? (
        <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>
      ) : null}
      <div className="relative">
        <button
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => (open ? closePanel() : setOpen(true))}
          className={triggerClass}
          title={hasValue ? display : undefined}
        >
          <span className={`block truncate ${hasValue ? "font-medium text-ink-800" : "font-normal text-ink-400"}`}>{display}</span>
        </button>
        {hasValue && !disabled ? (
          <button
            type="button"
            aria-label="Clear dates"
            onClick={clear}
            className="absolute right-9 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
          >
            ×
          </button>
        ) : null}
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400">
          <IconCalendar className="h-4 w-4" />
        </span>

        {open && !disabled && (
          <div className="date-range-panel absolute left-0 top-full z-[80] mt-1.5 w-full min-w-[17.5rem] rounded-xl border border-ink-200 bg-white p-3 shadow-lift">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {presets.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handlePreset(item.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    preset === item.value
                      ? "bg-deep-600 text-white"
                      : "bg-ink-100 text-ink-700 hover:bg-ink-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div ref={calendarHostRef} />
          </div>
        )}
      </div>
    </div>
  );
}
