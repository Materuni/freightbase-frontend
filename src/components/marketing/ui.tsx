import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowRight } from "@/components/icons";

/**
 * Shared marketing primitives for the homepage.
 *
 * Everything here is built from the same design tokens the product app uses
 * (brand = deep teal #104B59, accent = warm orange #FF7C46), so the marketing
 * site and the actual dashboard read as one system; see doc §25A.
 */

export function SectionHead({
  title, sub, onDark = false, align = "center", className = "",
}: {
  title: ReactNode; sub?: ReactNode;
  onDark?: boolean; align?: "center" | "left"; className?: string;
}) {
  const centered = align === "center";
  return (
    <div className={`${centered ? "mx-auto max-w-3xl text-center" : "max-w-2xl"} ${className}`}>
      <h2 className={`text-3xl leading-[1.12] sm:text-4xl lg:text-[2.75rem] ${onDark ? "text-white" : "text-brand-600"}`}>
        {title}
      </h2>
      {sub && (
        <p className={`mt-5 text-lg leading-relaxed ${onDark ? "text-ondark/80" : "text-ink-500"}`}>{sub}</p>
      )}
    </div>
  );
}

/**
 * Browser/app chrome wrapper. Product UI is the hero of the brand (doc §26),
 * so screens are framed like a real application window rather than dropped
 * onto the page as flat cards.
 */
export function AppFrame({
  label, children, className = "",
}: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-[var(--shadow-lift)] ${className}`}>
      <div className="flex items-center gap-2 border-b border-ink-200 bg-ink-50 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
        <span className="ml-3 truncate rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-ink-400 ring-1 ring-ink-200">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

/** A KPI tile as it appears inside the product. */
export function StatTile({
  value, label, tone = "default", hint,
}: { value: string; label: string; tone?: "default" | "accent" | "muted"; hint?: string }) {
  const valueTone =
    tone === "accent" ? "text-accent-600" : tone === "muted" ? "text-ink-500" : "text-brand-600";
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-4">
      <div className="truncate text-[11px] font-semibold uppercase tracking-wide text-ink-400">{label}</div>
      <div className={`mt-1.5 whitespace-nowrap text-xl font-extrabold tabular ${valueTone}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-ink-400">{hint}</div>}
    </div>
  );
}

const STATUS_TONES = {
  active: "bg-brand-50 text-brand-700",
  good: "bg-success-50 text-success-700",
  warn: "bg-warning-50 text-warning-700",
  late: "bg-error-50 text-error-700",
  accent: "bg-accent-50 text-accent-700",
  idle: "bg-ink-100 text-ink-600",
} as const;

/** Status chip mirroring the product's Badge, for use inside mockups. */
export function StatusChip({ children, tone = "active" }: { children: ReactNode; tone?: keyof typeof STATUS_TONES }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONES[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

/** Compact data table used inside the product mockups. */
export function MockTable({
  head, rows,
}: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-ink-200 bg-ink-50/70">
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-400">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-ink-100 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`px-4 py-3 ${j === 0 ? "font-semibold text-ink-800" : "text-ink-600"}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Icon mark that anchors each card. Squared with a hairline rather than a
 * circle inside a wide halo ring; the halo read as a generic template badge
 * and repeated forty times down the page.
 */
export function IconBadge({
  children, tone = "brand", className = "",
}: { children: ReactNode; tone?: "brand" | "accent" | "onDark"; className?: string }) {
  const tones = {
    brand: "bg-brand-50 text-brand-600 border-brand-100",
    accent: "bg-accent-50 text-accent-600 border-accent-200",
    onDark: "bg-white/10 text-accent-400 border-white/15",
  } as const;
  return (
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/**
 * Photograph card with the label set into the frame. The scrim is not
 * decoration: the photographs vary wildly in exposure, so the label needs a
 * guaranteed dark ground under it rather than luck.
 */
export function PhotoCard({
  src, alt, kicker, title, desc, href, className = "", priority = false,
}: {
  src: string; alt: string; kicker?: string; title: string;
  desc?: string; href?: string; className?: string; priority?: boolean;
}) {
  const card = (
    <figure className={`photo-scrim-card group relative isolate min-w-0 overflow-hidden rounded-2xl ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={1200}
        height={900}
        priority={priority}
        sizes="(min-width: 1024px) 30vw, 100vw"
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
      />
      <figcaption className="absolute inset-x-0 bottom-0 z-10 p-6">
        {kicker && <div className="caps text-[10px] text-accent-400">{kicker}</div>}
        <div className="font-display mt-2 text-xl font-extrabold text-white">{title}</div>
        {desc && <p className="mt-2 text-sm leading-relaxed text-ondark/80">{desc}</p>}
      </figcaption>
    </figure>
  );
  return href ? <Link href={href} className="block">{card}</Link> : card;
}

/* ── Buttons ──────────────────────────────────────────────────────────────
   The homepage had eleven hand-rolled buttons across nine sections: four
   different paddings, three different secondary borders and a footer copy
   of .btn-cta written out longhand. Premium reads as one button, repeated;
   so both variants live here and every section calls them. */

const BTN_BASE =
  "group inline-flex items-center justify-center gap-2 rounded-xl transition-all duration-300 ease-out motion-reduce:transform-none motion-reduce:transition-none";

const BTN_SIZE = {
  sm: "min-h-11 px-5 py-2.5 text-sm",
  md: "min-h-12 px-6 py-3 text-sm",
  lg: "min-h-13 px-7 py-3.5 text-base",
} as const;

type ButtonProps = {
  href: string;
  children: ReactNode;
  size?: keyof typeof BTN_SIZE;
  arrow?: boolean;
  full?: boolean;
  className?: string;
};

/** Internal routes go through Link; in-page anchors must not. */
function ButtonShell({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (href.startsWith("#")) return <a href={href} className={className}>{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}

function Arrow() {
  return <IconArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none" />;
}

/** Primary conversion button. Orange, ink label, never white on orange. */
export function CtaButton({ href, children, size = "lg", arrow = false, full = false, className = "" }: ButtonProps) {
  return (
    <ButtonShell
      href={href}
      className={`btn-cta ${BTN_BASE} ${BTN_SIZE[size]} font-bold ${full ? "w-full" : ""} hover:-translate-y-0.5 hover:shadow-[var(--shadow-cta)] ${className}`}
    >
      {children}
      {arrow && <Arrow />}
    </ButtonShell>
  );
}

const GHOST_TONES = {
  neutral: "border-field-border bg-white text-ink-700 hover:border-brand-600 hover:text-brand-700",
  brand: "border-brand-600 bg-white text-brand-700 hover:bg-brand-50",
  onDark: "border-white/25 bg-transparent text-white hover:border-white/45 hover:bg-white/10",
} as const;

/** Secondary button. Same silhouette and motion as the CTA, quieter skin. */
export function GhostButton({
  href, children, size = "lg", arrow = false, full = false, tone = "neutral", className = "",
}: ButtonProps & { tone?: keyof typeof GHOST_TONES }) {
  return (
    <ButtonShell
      href={href}
      className={`${BTN_BASE} ${BTN_SIZE[size]} border font-semibold ${GHOST_TONES[tone]} ${full ? "w-full" : ""} hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] ${className}`}
    >
      {children}
      {arrow && <Arrow />}
    </ButtonShell>
  );
}
