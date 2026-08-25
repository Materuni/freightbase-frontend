"use client";
import Link from "next/link";
import { PhotoCard } from "@/components/PhotoCard";
import { PLATFORM_NAME } from "@/lib/brand";
import { apexUrl, subdomain } from "@/lib/tenant";

const TESTIMONIAL = {
  quote: "We used to find out a truck was idle when the driver called in. Now it's on the dashboard before he leaves the yard.",
  name: "Baraka John",
  role: "Ops Manager, Kilimanjaro Traders",
  stats: [
    { v: "6 hrs", l: "saved daily" },
    { v: "31%", l: "faster collection" },
    { v: "Same day", l: "onboarding" },
  ],
};

function landingHref(): string {
  return subdomain() ? apexUrl() : "/";
}

function LandingLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (subdomain()) {
    return <a href={href} className={className}>{children}</a>;
  }
  return <Link href={href} className={className}>{children}</Link>;
}

/**
 * Split-screen auth layout: a clean white form panel on the left, and a
 * branded, photographic panel with social proof on the right (hidden on
 * small screens). Both /login and /register use this shell.
 */
export function AuthSplitShell({
  eyebrow, title, subtitle, children, footer,
}: {
  eyebrow?: string; title: string; subtitle: string;
  children: React.ReactNode; footer?: React.ReactNode;
}) {
  const homeHref = landingHref();
  const backLabel = subdomain() ? `Back to ${PLATFORM_NAME}` : "Back";

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* ── Form panel ── */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <LandingLink href={homeHref} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          {backLabel}
        </LandingLink>

        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-10">
          <LandingLink href={homeHref} className="mb-8 flex w-fit items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl brand-gradient text-lg font-extrabold text-white">S</div>
            <span className="font-display text-lg font-extrabold tracking-tight text-ink-900">Shehe<span className="text-brand-500">na</span></span>
          </LandingLink>

          {eyebrow && <span className="mb-2 text-xs font-bold uppercase tracking-wide text-accent-500">{eyebrow}</span>}
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">{subtitle}</p>

          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6">{footer}</div>}
        </div>

        <p className="text-center text-xs text-ink-400 lg:text-left">&copy; {new Date().getFullYear()} {PLATFORM_NAME}</p>
      </div>

      {/* ── Branded panel ── */}
      <div className="relative hidden lg:block">
        <PhotoCard seed="freightbase-auth-panel" width={1200} height={1600} overlay="navy" className="h-full w-full" priority>
          <div className="relative z-10 flex h-full flex-col items-start justify-center gap-8 px-12 py-16">
            <div className="w-full max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-200 backdrop-blur-sm">
                Your own subdomain, your own workspace
              </span>
              <h2 className="font-display mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
                Every clearing file, truck and invoice — tracked the moment it happens.
              </h2>
            </div>

            <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-xl">
              <p className="text-base leading-relaxed text-white">&ldquo;{TESTIMONIAL.quote}&rdquo;</p>
              <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4">
                <div className="grid h-10 w-10 place-items-center rounded-full brand-gradient text-sm font-bold text-white">
                  {TESTIMONIAL.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{TESTIMONIAL.name}</div>
                  <div className="text-xs text-ink-300">{TESTIMONIAL.role}</div>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                {TESTIMONIAL.stats.map((s) => (
                  <div key={s.l} className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-center">
                    <div className="font-display text-sm font-extrabold text-white">{s.v}</div>
                    <div className="text-[10px] text-ink-300">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </PhotoCard>
      </div>
    </div>
  );
}
