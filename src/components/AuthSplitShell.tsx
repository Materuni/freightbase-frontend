"use client";
import Link from "next/link";
import Image from "next/image";
import { PLATFORM_NAME } from "@/lib/brand";
import { IconCheck } from "@/components/icons";

/**
 * Split-screen auth layout: a clean white form panel on the left, and a
 * branded deep-teal panel on the right (hidden on small screens). Both
 * /login and /register use this shell.
 *
 * The right panel previously carried a stock photo and an unverified customer
 * testimonial with performance figures. Both were removed per doc §6 and
 * §31.4. The photograph is back — but as atmosphere behind copy that states
 * what the product does, not as a frame for a claim nobody can check.
 */

const PROOF_POINTS = [
  "Clients, clearance files, fleet, trips, fuel, invoices and payments in one workspace",
  "Your own private environment on your own subdomain",
  "Roles and departments so operations, clearing, fleet and finance share one system",
];

export function AuthSplitShell({
  eyebrow, title, subtitle, children, footer,
}: {
  eyebrow?: string; title: string; subtitle: string;
  children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="marketing grid min-h-screen bg-white lg:grid-cols-2">
      {/* ── Form panel ── */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link href="/" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          Back
        </Link>

        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-10">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent-500 text-lg font-extrabold text-[var(--color-cta-fg)]">S</div>
            <span className="font-display text-lg font-extrabold tracking-tight text-ink-900">Shehe<span className="text-accent-500">na</span></span>
          </div>

          {eyebrow && <span className="mb-3 w-fit"><span className="eyebrow">{eyebrow}</span></span>}
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">{subtitle}</p>

          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6">{footer}</div>}
        </div>

        <p className="text-center text-xs text-ink-400 lg:text-left">&copy; {new Date().getFullYear()} {PLATFORM_NAME}</p>
      </div>

      {/* ── Branded panel ── */}
      <div className="relative hidden isolate overflow-hidden bg-ink-950 lg:block">
        <Image
          src="/img/hero-port.webp"
          alt=""
          aria-hidden
          fill
          sizes="50vw"
          className="absolute inset-0 -z-20 object-cover"
        />
        <div className="photo-scrim-even absolute inset-0 -z-10" aria-hidden />
        <div className="grain absolute inset-0 -z-10" aria-hidden />
        <div className="relative z-10 flex h-full flex-col justify-center gap-10 px-12 py-16">
          <div className="max-w-lg">
            <span className="eyebrow eyebrow-on-dark">The operating system for logistics companies</span>
            <h2 className="mt-6 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-4xl">
              Run your logistics company from one system.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ondark/80">
              Manage clients, clearing files, fleet, trips, fuel, invoices and payments in one
              connected system built for logistics businesses.
            </p>
          </div>

          <ul className="max-w-lg space-y-4">
            {PROOF_POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm leading-relaxed text-ondark/80">
                <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
                {p}
              </li>
            ))}
          </ul>

          <p className="max-w-lg font-display text-lg font-extrabold text-accent-400">
            What&rsquo;s moving. What&rsquo;s waiting. What&rsquo;s owed.
          </p>
        </div>
      </div>
    </div>
  );
}
