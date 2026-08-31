"use client";
import { useId } from "react";

/* Deep teal is the primary data series, warm orange the highlight/comparison
   value, then muted teal-neutrals (doc §25A: "Do not create rainbow-coloured
   charts"). The last three are semantic and only surface when a series count
   genuinely runs that deep. */
const PALETTE = ["#104b59", "#ff7c46", "#3f8496", "#86b0b9", "#1a6377", "#c2cfd2", "#12b76a", "#f79009"];

/** Chart chrome — grid lines, tracks and axis labels. */
const CHART_TRACK = "#dce5e7";
const CHART_GRID = "#eff3f3";
const CHART_LABEL = "#8a9ca1";
export const CHART_PRIMARY = "#104b59";
export const CHART_HIGHLIGHT = "#ff7c46";

/** Donut with a center total label */
export function Donut({ data, size = 168, centerLabel }: { data: { label: string; value: number }[]; size?: number; centerLabel?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={CHART_TRACK} strokeWidth={14} />
          {data.map((d, i) => {
            const dash = (d.value / total) * c;
            const el = (
              <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={PALETTE[i % PALETTE.length]} strokeWidth={14}
                strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-offset}
                style={{ transition: "stroke-dashoffset .5s ease" }} />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-ink-900">{total}</span>
          <span className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{centerLabel ?? "total"}</span>
        </div>
      </div>
      <ul className="flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2 text-ink-600">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="capitalize">{d.label.replace(/_/g, " ")}</span>
            <span className="ml-auto font-semibold text-ink-800">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Radial progress gauge with a big % in the middle */
export function Gauge({ value, label, size = 150, color = CHART_PRIMARY }: { value: number; label: string; size?: number; color?: string }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const id = useId();
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3f8496" /><stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={CHART_TRACK} strokeWidth={12} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={12}
            strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`}
            style={{ transition: "stroke-dasharray .6s ease" }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="text-2xl font-extrabold text-ink-900">{Math.round(pct)}%</span>
        </div>
      </div>
      <span className="mt-1 text-sm font-medium text-ink-500">{label}</span>
    </div>
  );
}

/** Two-series smooth area chart (billed vs paid) with grid + labels */
export function MultiAreaChart({ data, series, height = 240 }:
  { data: any[]; series: { key: string; label: string; color: string }[]; height?: number }) {
  const id = useId();
  const w = 720, padL = 8, padB = 26, padT = 14;
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0)));
  const innerH = height - padB - padT;
  const step = data.length > 1 ? (w - padL) / (data.length - 1) : w;
  const x = (i: number) => padL + i * step;
  const y = (v: number) => padT + innerH - (v / max) * innerH;

  function smooth(pts: number[][]) {
    if (pts.length < 2) return "";
    let d = `M ${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const cx = (x0 + x1) / 2;
      d += ` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    return d;
  }

  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }}>
      <defs>
        {series.map((s) => (
          <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {[0.25, 0.5, 0.75, 1].map((g, i) => (
        <line key={i} x1={padL} x2={w} y1={padT + innerH * (1 - g)} y2={padT + innerH * (1 - g)}
          stroke={CHART_GRID} strokeWidth={1} />
      ))}
      {series.map((s) => {
        const pts = data.map((d, i) => [x(i), y(d[s.key] || 0)]);
        const line = smooth(pts);
        const area = `${line} L ${x(data.length - 1)},${padT + innerH} L ${padL},${padT + innerH} Z`;
        return (
          <g key={s.key}>
            <path d={area} fill={`url(#${id}-${s.key})`} />
            <path d={line} fill="none" stroke={s.color} strokeWidth={2.5} />
          </g>
        );
      })}
      {data.map((d, i) => (
        <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill={CHART_LABEL}>{d.month}</text>
      ))}
    </svg>
  );
}

/** Horizontal ranked bars (top clients) */
export function RankedBars({ data, fmt }: { data: { label: string; value: number }[]; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-3.5">
      {data.map((d, i) => (
        <div key={i}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate text-ink-700">{d.label}</span>
            <span className="font-semibold text-ink-800">{fmt ? fmt(d.value) : d.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full brand-gradient" style={{ width: `${(d.value / max) * 100}%`, transition: "width .6s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
