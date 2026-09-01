import Link from "next/link";
import { Logo } from "@/components/Logo";
import { IconArrowRight, IconCheck } from "@/components/icons";
import { CtaButton, GhostButton } from "@/components/marketing/ui";
import type { SeoLandingPage as SeoLandingPageData } from "@/lib/seoLandingPages";
import { SEO_LANDING_PAGE_BY_SLUG } from "@/lib/seoLandingPages";

export function SeoLandingPage({ page }: { page: SeoLandingPageData }) {
  return (
    <div className="marketing min-h-screen bg-white text-ink-700">
      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/95 backdrop-blur-md">
        <nav aria-label="Primary navigation" className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-5">
          <Link href="/" aria-label="Shehena home"><Logo className="h-8" /></Link>
          <div className="ml-auto hidden items-center gap-6 text-sm font-semibold text-ink-600 md:flex">
            <Link href="/clearing-forwarding-software" className="hover:text-brand-600">Clearing</Link>
            <Link href="/transport-management-system" className="hover:text-brand-600">Transport</Link>
            <Link href="/fleet-management-software" className="hover:text-brand-600">Fleet</Link>
            <Link href="/logistics-invoicing-software" className="hover:text-brand-600">Finance</Link>
          </div>
          <CtaButton href="/register" size="md">Start free</CtaButton>
        </nav>
      </header>

      <main>
        <section className="relative isolate overflow-hidden bg-ink-950 px-6 py-24 text-white sm:py-32">
          <div className="dot-grid-dark absolute inset-0 -z-10 opacity-30" aria-hidden />
          <div className="mx-auto max-w-5xl text-center">
            <nav aria-label="Breadcrumb" className="mb-8 text-sm text-ondark/70">
              <ol className="flex items-center justify-center gap-2">
                <li><Link href="/" className="hover:text-white">Home</Link></li>
                <li aria-hidden>/</li>
                <li aria-current="page">{page.eyebrow}</li>
              </ol>
            </nav>
            <p className="caps text-[11px] text-accent-400">{page.eyebrow}</p>
            <h1 className="display-poster mx-auto mt-6 max-w-4xl text-4xl sm:text-6xl lg:text-7xl">
              {page.h1}
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-lg leading-relaxed text-ondark/80">
              {page.intro}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <CtaButton href="/register" arrow>Start free</CtaButton>
              <GhostButton href="#workflow" tone="onDark">See how it works</GhostButton>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-start gap-10 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="caps text-[10px] text-brand-600">The operational problem</p>
            <h2 className="mt-4 text-3xl text-ink-900 sm:text-4xl">{page.problemTitle}</h2>
          </div>
          <p className="text-lg leading-relaxed text-ink-600">{page.problem}</p>
        </section>

        <section className="bg-ink-50 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-3xl">
              <p className="caps text-[10px] text-brand-600">Core capabilities</p>
              <h2 className="mt-4 text-3xl text-ink-900 sm:text-4xl">{page.featuresTitle}</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {page.features.map((feature) => (
                <article key={feature.title} className="rounded-2xl border border-ink-200 bg-white p-7 shadow-[var(--shadow-card)]">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-brand-700">
                    <IconCheck className="h-4 w-4" />
                  </span>
                  <h3 className="mt-5 text-lg text-ink-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="mx-auto max-w-6xl px-6 py-24">
          <div className="max-w-3xl">
            <p className="caps text-[10px] text-brand-600">How it works</p>
            <h2 className="mt-4 text-3xl text-ink-900 sm:text-4xl">{page.workflowTitle}</h2>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {page.workflow.map((step, index) => (
              <li key={step} className="flex items-center gap-4 rounded-xl border border-ink-200 p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-deep-600 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <span className="font-semibold text-ink-800">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-brand-50 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl text-ink-900 sm:text-3xl">Explore connected logistics workflows</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {page.related.map((slug) => {
                const related = SEO_LANDING_PAGE_BY_SLUG.get(slug);
                if (!related) return null;
                return (
                  <Link key={slug} href={`/${slug}`} className="group flex items-center justify-between rounded-xl border border-brand-200 bg-white p-5 font-semibold text-ink-800 transition hover:border-brand-500 hover:text-brand-700">
                    {related.eyebrow.replace(" Tanzania", "")}
                    <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-ink-950 px-6 py-24 text-center text-white">
          <h2 className="text-3xl sm:text-5xl">Run the operation from one connected system.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-ondark/75">Create a private Shehena workspace for your logistics company and bring your daily records together.</p>
          <div className="mt-8"><CtaButton href="/register" arrow>Start free</CtaButton></div>
        </section>
      </main>

      <footer className="bg-ink-950 px-6 pb-10 text-ondark/65">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 border-t border-white/10 pt-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <Logo reverse className="h-7" />
          <p>Logistics management software for Tanzania and East Africa.</p>
          <Link href="/" className="font-semibold text-white hover:text-accent-400">Back to Shehena</Link>
        </div>
      </footer>
    </div>
  );
}
