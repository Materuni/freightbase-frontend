"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { subdomain } from "@/lib/tenant";
import { useAuth } from "@/lib/auth";
import {
  IconTruck, IconFile, IconInvoice, IconFuel, IconUsers, IconLayers,
  IconCheck, IconArrowRight, IconGlobe, IconShield, IconBolt,
} from "@/components/icons";
import { PhotoCard } from "@/components/PhotoCard";
import { PLATFORM_NAME } from "@/lib/brand";

const CLIENTS = [
  "Kilimanjaro Traders", "Serengeti Imports", "Zanzibar Spice Co", "Ruaha Minerals",
  "Victoria Agro", "Selous Timber", "Ngorongoro Retail", "Pemba Foods",
];

const PROBLEM_ROWS = [
  { entry: "Clearance file status", before: "Known only when you call operations", after: "Live from Opened to Closed, on your phone" },
  { entry: "Truck availability", before: "Found out when dispatch calls around", after: "Every vehicle's status, one glance" },
  { entry: "Unbilled trips", before: "Discovered at month-end reconciliation", after: "Invoiced the day the trip closes" },
  { entry: "Outstanding invoices", before: "Chased when someone remembers", after: "Aged automatically, chased on schedule" },
  { entry: "Fuel spend", before: "Reconciled from paper slips, weeks later", after: "Tracked to the liter, per vehicle, live" },
];

const MODULES = [
  { Icon: IconUsers, title: "Clients & directory", desc: "Every customer you clear or transport for, with service history in one place." },
  { Icon: IconTruck, title: "Fleet & drivers", desc: "Trucks, trailers and drivers with live operational status — available, on trip, in maintenance." },
  { Icon: IconLayers, title: "Trips & dispatch", desc: "Plan, assign and track transportation jobs from quotation to delivery." },
  { Icon: IconFile, title: "Clearance files", desc: "Import, export, transit and bond files — status and priority visible to the whole team." },
  { Icon: IconInvoice, title: "Invoicing & receivables", desc: "Bill clients, record payments, and see exactly what's overdue and by how long." },
  { Icon: IconFuel, title: "Fuel management", desc: "Providers, stations and fuel orders per vehicle — spend that reconciles itself." },
];

const STEPS = [
  { n: "01", title: "Create your workspace", desc: "Name your company and get a private workspace on its own subdomain. Under two minutes." },
  { n: "02", title: "Bring your fleet & clients in", desc: "Register vehicles, drivers and clients — or invite your team to do it with you." },
  { n: "03", title: "Run the day", desc: "Open clearance files, dispatch trips, issue invoices, log fuel orders as they happen." },
  { n: "04", title: "Get paid", desc: "Track receivables, record payments, see what's overdue — aged automatically, not from memory." },
];

const TESTIMONIALS = [
  { quote: "We used to find out a truck was idle when the driver called in. Now it's on the dashboard before he leaves the yard.", stat: "6 hrs", statLabel: "saved daily", name: "Baraka John", role: "Ops Manager, Kilimanjaro Traders" },
  { quote: "Every unpaid invoice used to live in someone's head. Now it's aged automatically and finance chases it without me asking.", stat: "31%", statLabel: "faster collection", name: "Neema Said", role: "Director, Serengeti Imports" },
  { quote: "Onboarding a new client used to mean a new spreadsheet. Now it's one form and they're in the system, isolated from everyone else's.", stat: "Same day", statLabel: "client onboarding", name: "Grace Kimaro", role: "Owner, Ruaha Minerals" },
];

const PLANS = [
  { code: "starter", name: "Starter", price: "TZS 60,000", per: "/month", desc: "For a single office finding its feet.", features: ["Up to 3 team members", "Clients, fleet & trips", "Clearance files", "Basic invoicing"] },
  { code: "growth", name: "Growth", price: "TZS 120,000", per: "/month", desc: "For teams running daily operations.", features: ["Up to 15 team members", "Everything in Starter", "Fuel management", "Receivables & aging analytics"], featured: true },
  { code: "enterprise", name: "Enterprise", price: "Custom", per: "", desc: "For multi-branch or high-volume operators.", features: ["Unlimited team members", "Everything in Growth", "Priority support", "Custom onboarding"] },
];

const FAQ = [
  { q: `Is my company's data really separate from other companies on ${PLATFORM_NAME}?`, a: "Yes. Every workspace runs on its own isolated database schema — not just a filter in shared tables. Another company's staff cannot query your data even with a bug on our side; the database itself won't let them." },
  { q: "Do we need our own IT team to set this up?", a: "No. Registration provisions your workspace automatically — subdomain, database and first admin account — in under two minutes. No servers, no installs." },
  { q: "Can I invite my staff with different permissions?", a: "Yes. Owners and admins can invite team members as Administrator, Staff or Viewer from the Team page, each scoped to your workspace only." },
  { q: "What happens to our data if we cancel?", a: "Your workspace and its data remain yours. Nothing is deleted without your request, and export is always available." },
];

export default function Home() {
  const router = useRouter();
  const access = useAuth((s) => s.access);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (!subdomain()) return;
    setRedirecting(true);
    router.replace(access ? "/dashboard" : "/login");
  }, [access, router]);

  if (redirecting) return null;

  return (
    <div className="min-h-screen bg-white text-ink-800">
      {/* ── Nav ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl brand-gradient text-lg font-extrabold text-white">S</div>
            <span className="text-lg font-extrabold text-ink-900">Shehe<span className="text-brand-500">na</span></span>
          </div>
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-600 md:flex">
            <a href="#modules" className="hover:text-ink-900">Modules</a>
            <a href="#how-it-works" className="hover:text-ink-900">How it works</a>
            <a href="#pricing" className="hover:text-ink-900">Pricing</a>
            <a href="#faq" className="hover:text-ink-900">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/login" className="hidden text-sm font-semibold text-ink-600 hover:text-ink-900 sm:block">Sign in</Link>
            <Link href="/register" className="inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-500/25 hover:brightness-105">
              Create your workspace <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="auth-canvas relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-20 sm:pt-28 lg:grid-cols-2 lg:gap-10">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-200">
              <IconGlobe className="h-3.5 w-3.5" /> Your own subdomain, your own workspace
            </span>
            <h1 className="mx-auto mt-6 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl lg:mx-0">
              Every clearing file, truck and invoice — <span className="text-gradient">tracked the moment it happens.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-ink-300 lg:mx-0">
              {PLATFORM_NAME} gives your clearing, forwarding or transport company its own isolated platform — clients, fleet, trips, clearance files, invoices and fuel, all posting themselves as the day runs.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link href="/register" className="inline-flex w-full items-center justify-center gap-2 rounded-xl brand-gradient px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-brand-500/30 hover:brightness-105 sm:w-auto">
                Create your workspace <IconArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how-it-works" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-7 py-3.5 text-base font-semibold text-white hover:bg-white/10 sm:w-auto">
                See how it works
              </a>
            </div>
            <p className="mt-4 text-sm text-ink-400">Free for 14 days · No card required · Cancel anytime</p>

            <div className="mx-auto mt-12 grid max-w-lg grid-cols-2 gap-4 lg:mx-0">
              {[
                { v: "99.9%", l: "Uptime" },
                { v: "< 2 min", l: "To first invoice" },
                { v: "Isolated", l: "Per-tenant database" },
                { v: "24/7", l: "Live operations view" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-sm">
                  <div className="text-xl font-extrabold text-white">{s.v}</div>
                  <div className="mt-1 text-xs text-ink-400">{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <PhotoCard seed="freightbase-hero-yard" width={900} height={1100} overlay="navy" priority
              className="aspect-[4/5] w-full rounded-3xl border border-white/10 shadow-2xl shadow-brand-900/40 sm:aspect-[9/10]" />
            <div className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-ink-800 shadow-lg backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live workspace
            </div>
            <div className="absolute -bottom-6 -left-6 w-64 rounded-2xl border border-ink-100 bg-white p-4 shadow-2xl sm:-left-10">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl brand-gradient text-white"><IconTruck className="h-5 w-5" /></div>
                <div>
                  <div className="text-sm font-bold text-ink-900">9 vehicles tracked</div>
                  <div className="text-xs text-ink-400">2 on trip · 5 available</div>
                </div>
              </div>
            </div>
            <div className="absolute -right-4 bottom-16 hidden w-52 rounded-2xl border border-ink-100 bg-white p-4 shadow-2xl sm:block">
              <div className="text-xs font-semibold text-ink-400">Collection rate</div>
              <div className="mt-1 text-2xl font-extrabold text-brand-600">78%</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Logo strip ─────────────────────────────────────────── */}
      <section className="border-b border-ink-100 bg-ink-50/60 py-8">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-5 text-center text-xs font-semibold uppercase tracking-wide text-ink-400">Trusted by clearing &amp; freight businesses across the region</p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-70">
            {CLIENTS.map((c) => <span key={c} className="text-sm font-bold text-ink-400">{c}</span>)}
          </div>
        </div>
      </section>

      {/* ── Problem / solution ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-wide text-accent-500">The problem</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">A binder doesn't tell you what it's costing you</h2>
          <p className="mt-4 text-ink-500">Paper files and WhatsApp groups record the past, if you're lucky. Here's what quietly leaks out of that, and what {PLATFORM_NAME} does instead.</p>
        </div>
        <div className="mt-12 overflow-x-auto rounded-2xl border border-ink-200">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-ink-900 text-left text-white">
                <th className="px-6 py-4 font-semibold">Entry</th>
                <th className="px-6 py-4 font-semibold text-ink-400">The old way</th>
                <th className="px-6 py-4 font-semibold text-brand-300">On {PLATFORM_NAME}</th>
              </tr>
            </thead>
            <tbody>
              {PROBLEM_ROWS.map((r, i) => (
                <tr key={r.entry} className={i % 2 ? "bg-ink-50/60" : "bg-white"}>
                  <td className="px-6 py-4 font-semibold text-ink-800">{r.entry}</td>
                  <td className="px-6 py-4 text-ink-500">{r.before}</td>
                  <td className="px-6 py-4 font-medium text-ink-800">
                    <span className="inline-flex items-center gap-2"><IconCheck className="h-4 w-4 shrink-0 text-brand-500" />{r.after}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Modules ─────────────────────────────────────────── */}
      <section id="modules" className="bg-ink-950 py-24 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-wide text-brand-400">Modules</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Everything the business needs, in one workspace</h2>
            <p className="mt-4 text-ink-400">Every module lives inside your own isolated workspace — nothing shared, nothing crossed with another company.</p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <div key={m.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-brand-500/40 hover:bg-white/[0.06]">
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl brand-gradient text-white"><m.Icon /></div>
                <h3 className="font-bold text-white">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-400">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Showcase banner ─────────────────────────────────────────── */}
      <section className="relative">
        <PhotoCard seed="freightbase-warehouse" width={1920} height={820} overlay="dark" className="h-[420px] w-full sm:h-[380px]">
          <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center px-6">
            <span className="text-sm font-bold uppercase tracking-wide text-brand-300">Built for the floor, not just the office</span>
            <h2 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              From the yard to the ledger, one workspace sees it all.
            </h2>
            <div className="mt-8 flex flex-wrap gap-4">
              {[
                { v: "46", l: "Trips tracked this month" },
                { v: "TZS 226M+", l: `Invoiced through ${PLATFORM_NAME}` },
                { v: "12", l: "Clients on one account" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-sm">
                  <div className="text-lg font-extrabold text-white">{s.v}</div>
                  <div className="text-xs text-ink-300">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </PhotoCard>
      </section>

      {/* ── Who it's for ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-wide text-accent-500">Who it's for</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">The businesses that keep cargo moving</h2>
          <p className="mt-4 text-ink-500">Clearing agents, forwarders, haulage operators. Not tech startups — the businesses that actually move this region's trade.</p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { Icon: IconFile, t: "Clearing & forwarding", d: "Customs files tracked stage to stage", seed: "fb-who-clearing", overlay: "navy" as const },
            { Icon: IconTruck, t: "Transport & haulage", d: "Every truck, one live view", seed: "fb-who-transport", overlay: "brand" as const },
            { Icon: IconLayers, t: "Import / export brokers", d: "Client history, never re-typed", seed: "fb-who-brokers", overlay: "dark" as const },
            { Icon: IconShield, t: "Bonded & transit operators", d: "Isolated books, closed with confidence", seed: "fb-who-bonded", overlay: "navy" as const },
          ].map((w) => (
            <div key={w.t} className="overflow-hidden rounded-2xl border border-ink-200">
              <PhotoCard seed={w.seed} width={480} height={320} overlay={w.overlay} className="h-28 w-full">
                <div className="absolute bottom-3 left-3 grid h-9 w-9 place-items-center rounded-xl bg-white/95 text-brand-600 shadow"><w.Icon className="h-4 w-4" /></div>
              </PhotoCard>
              <div className="p-5">
                <h3 className="font-bold text-ink-900">{w.t}</h3>
                <p className="mt-1 text-sm text-ink-500">{w.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────── */}
      <section id="how-it-works" className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-wide text-brand-500">How it works</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">Four steps, and you're running</h2>
            <p className="mt-4 text-ink-500">No consultants, no three-month rollout. Most companies invoice from {PLATFORM_NAME} the same day they sign up.</p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-ink-200 bg-white p-6">
                <div className="text-3xl font-extrabold text-brand-100">{s.n}</div>
                <h3 className="mt-2 font-bold text-ink-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-wide text-accent-500">Customers</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">What changed for them</h2>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="flex flex-col rounded-2xl border border-ink-200 p-7">
              <p className="flex-1 text-ink-700">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-6 flex items-end justify-between border-t border-ink-100 pt-5">
                <div>
                  <div className="font-bold text-ink-900">{t.name}</div>
                  <div className="text-xs text-ink-500">{t.role}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold text-brand-500">{t.stat}</div>
                  <div className="text-[11px] text-ink-400">{t.statLabel}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────── */}
      <section id="pricing" className="bg-ink-950 py-24 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-wide text-brand-400">Rate card</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Priced for regional operators, not Silicon Valley</h2>
            <p className="mt-4 text-ink-400">Every plan gets a fully isolated workspace on its own subdomain. Upgrade any time as you grow.</p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.code} className={`relative rounded-2xl border p-7 ${p.featured ? "border-brand-400 bg-white/[0.06] shadow-xl shadow-brand-500/10" : "border-white/10 bg-white/[0.03]"}`}>
                {p.featured && <span className="absolute -top-3 left-7 rounded-full accent-gradient px-3 py-1 text-xs font-bold text-white">Most popular</span>}
                <h3 className="font-bold text-white">{p.name}</h3>
                <p className="mt-1 text-sm text-ink-400">{p.desc}</p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">{p.price}</span>
                  <span className="text-sm text-ink-400">{p.per}</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-ink-300">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2"><IconCheck className="h-4 w-4 shrink-0 text-brand-400" />{f}</li>
                  ))}
                </ul>
                <Link href="/register" className={`mt-7 block rounded-xl px-4 py-3 text-center text-sm font-semibold ${p.featured ? "brand-gradient text-white" : "border border-white/15 text-white hover:bg-white/5"}`}>
                  Start with {p.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────── */}
      <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
        <div className="text-center">
          <span className="text-sm font-bold uppercase tracking-wide text-accent-500">FAQ</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink-900">Questions, answered</h2>
        </div>
        <div className="mt-10 space-y-3">
          {FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────────────── */}
      <section className="auth-canvas relative overflow-hidden py-24 text-center">
        <div className="mx-auto max-w-2xl px-6">
          <IconBolt className="mx-auto h-9 w-9 text-accent-400" />
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Your workspace is two minutes away.</h2>
          <p className="mt-3 text-ink-300">No card, no consultant, no shared database with anyone else.</p>
          <Link href="/register" className="mt-8 inline-flex items-center gap-2 rounded-xl brand-gradient px-8 py-3.5 text-base font-semibold text-white shadow-xl shadow-brand-500/30 hover:brightness-105">
            Create your workspace <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="border-t border-ink-100 bg-white py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg brand-gradient text-sm font-extrabold text-white">S</div>
            <span className="font-bold text-ink-900">Shehe<span className="text-brand-500">na</span></span>
          </div>
          <p className="text-sm text-ink-400">&copy; {new Date().getFullYear()} {PLATFORM_NAME}. A workspace of your own, for your business alone.</p>
        </div>
      </footer>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-ink-200">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink-800">
        {q}
        <span className={`shrink-0 text-ink-400 transition-transform ${open ? "rotate-45" : ""}`}>+</span>
      </button>
      {open && <p className="px-5 pb-4 text-sm leading-relaxed text-ink-500">{a}</p>}
    </div>
  );
}
