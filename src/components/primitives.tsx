"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ variant = "primary", className = "", loading = false, disabled, children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "subtle"; loading?: boolean }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "brand-gradient text-white shadow-lg shadow-brand-600/25 hover:brightness-110",
    ghost: "border border-ink-200 bg-white text-ink-700 hover:bg-ink-50",
    subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100",
  } as const;
  return (
    <button className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} {...props}>
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <input
        className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-600">{label}</span>}
      <select
        className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-800 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
        {...props}
      >{children}</select>
    </label>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card shadow-sm ${className}`}>{children}</div>;
}

const TONES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700", paid: "bg-emerald-50 text-emerald-700",
  available: "bg-emerald-50 text-emerald-700", completed: "bg-emerald-50 text-emerald-700",
  released: "bg-emerald-50 text-emerald-700", exited: "bg-emerald-50 text-emerald-700", approved: "bg-emerald-50 text-emerald-700", closed: "bg-emerald-50 text-emerald-700",
  draft: "bg-ink-100 text-ink-600", planned: "bg-ink-100 text-ink-600", opened: "bg-ink-100 text-ink-600",
  in_transit: "bg-brand-50 text-brand-700", on_trip: "bg-brand-50 text-brand-700", sent: "bg-brand-50 text-brand-700",
  overdue: "bg-red-50 text-red-700", cancelled: "bg-red-50 text-red-700", rejected: "bg-red-50 text-red-700", past_due: "bg-red-50 text-red-700", failed: "bg-red-50 text-red-700",
  requested: "bg-amber-50 text-amber-700", pending: "bg-amber-50 text-amber-700", high: "bg-amber-50 text-amber-700",
  trialing: "bg-amber-50 text-amber-700", limited: "bg-amber-50 text-amber-700",
};
export function Badge({ value }: { value: string }) {
  const tone = TONES[value] ?? "bg-brand-50 text-brand-700";
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${tone}`}>{String(value).replace(/_/g, " ")}</span>;
}
