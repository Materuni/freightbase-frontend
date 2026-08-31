"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { subdomain } from "@/lib/tenant";
import { useAuth } from "@/lib/auth";
import {
  IconTruck, IconFile, IconInvoice, IconFuel, IconUsers, IconLayers,
  IconCheck, IconArrowRight, IconShield, IconReport, IconBuilding,
  IconCash, IconCard, IconClock, IconGrid, IconTrend, IconGlobe,
} from "@/components/icons";
import { PLATFORM_NAME } from "@/lib/brand";
import { Eyebrow, SectionHead, AppFrame, StatTile, StatusChip, MockTable, IconBadge, PhotoCard } from "@/components/marketing/ui";
import { LiveOperations } from "@/components/marketing/ProductViews";

/* ── Section 03: business categories, not unverified customer logos (doc §6) ── */
const BUSINESS_TYPES = [
  "Clearing & Forwarding", "Transport & Haulage", "Freight Forwarding",
  "Transit Operations", "Import & Export",
];

/* ── Section 04: how most logistics companies run today (doc §7) ── */
const FRAGMENTS = [
  { tool: "Excel", what: "Customer lists, vehicle records, invoice tracking" },
  { tool: "WhatsApp", what: "Trip updates and coordination" },
  { tool: "Paper files", what: "Clearance documentation" },
  { tool: "Phone calls", what: "Truck and driver status" },
  { tool: "Separate accounting", what: "Invoices and customer balances" },
];

/* ── Section 05: operational before/after (doc §8) ── */
const BEFORE_AFTER = [
  { q: "“Where’s the truck?”", before: "Call dispatch.", after: "Truck status", afterDetail: "Visible on the fleet view." },
  { q: "“Has the file cleared?”", before: "Message the clearing agent.", after: "Clearance progress", afterDetail: "Visible on the file, stage by stage." },
  { q: "“Did we invoice this trip?”", before: "Check Excel.", after: "Trip billing", afterDetail: "Connected to the operation." },
  { q: "“How much fuel did that truck use?”", before: "Look through fuel slips.", after: "Fuel usage", afterDetail: "Recorded against the vehicle or trip." },
  { q: "“Which customers haven’t paid?”", before: "Ask finance or open another spreadsheet.", after: "Outstanding invoices", afterDetail: "Available from the finance view." },
];

/* ── Section 06: the job lifecycle (doc §9) ── */
const WORKFLOW = [
  { n: "01", title: "Create the customer job", Icon: IconUsers, items: ["Client", "Cargo", "Route", "Service", "Charges"] },
  { n: "02", title: "Handle clearance", Icon: IconFile, items: ["Clearance file", "Documents", "Customs progress", "Responsible member"] },
  { n: "03", title: "Assign transport", Icon: IconTruck, items: ["Vehicle", "Driver", "Route", "Dispatch details"] },
  { n: "04", title: "Run the trip", Icon: IconFuel, items: ["Trip progress", "Fuel", "Expenses", "Operational updates"] },
  { n: "05", title: "Complete the job", Icon: IconCheck, items: ["Completion record", "Supporting information"] },
  { n: "06", title: "Invoice the customer", Icon: IconInvoice, items: ["Completed work", "Charges", "Billing"] },
  { n: "07", title: "Track payment", Icon: IconCash, items: ["Paid", "Partially paid", "Overdue", "Receivables ageing"] },
];

/* ── Section 07: departments (doc §10) ── */
const DEPARTMENTS = [
  { Icon: IconLayers, name: "Operations", desc: "Manage jobs, trips, assignments and daily operational activity." },
  { Icon: IconFile, name: "Clearing", desc: "Manage customs files, documentation, clearance progress and responsibilities." },
  { Icon: IconTruck, name: "Fleet", desc: "Manage vehicles, drivers, availability, maintenance and fuel." },
  { Icon: IconInvoice, name: "Finance", desc: "Manage invoicing, receivables, customer balances and payments." },
  { Icon: IconTrend, name: "Management", desc: "See company-wide operational and financial performance." },
];

/* ── Section 09: business outcomes (doc §13) ── */
const OUTCOMES = [
  { Icon: IconInvoice, title: "Invoice faster", desc: "Completed work can flow directly into billing instead of waiting for month-end reconciliation." },
  { Icon: IconTruck, title: "Reduce idle assets", desc: "Know which vehicles are available, assigned, in transit or under maintenance." },
  { Icon: IconFuel, title: "Control fuel spend", desc: "Track fuel consumption and operational costs by vehicle or trip." },
  { Icon: IconCash, title: "Collect sooner", desc: "See unpaid and overdue customer balances clearly, aged automatically." },
  { Icon: IconUsers, title: "Reduce operational dependency", desc: "Information lives in the system, not only in individual phones, notebooks or spreadsheets." },
  { Icon: IconReport, title: "Make better decisions", desc: "Management works from one reliable operational picture." },
];

/* ── Section 11: solutions by business type (doc §14) ── */
const SOLUTIONS = [
  { img: "/img/sector-clearing.webp", alt: "Container terminal seen from above", kicker: "Customs & documentation",
    title: "Clearing & Forwarding", desc: "Manage customs files, documentation and clearance progress without chasing updates." },
  { img: "/img/sector-transport.webp", alt: "Haulage truck on a trunk road at dusk", kicker: "Vehicles & drivers",
    title: "Transport & Haulage", desc: "Know where vehicles are assigned, what is active and where capacity is available." },
  { img: "/img/sector-forwarding.webp", alt: "Containers laid out across a shipping terminal", kicker: "Jobs & billing",
    title: "Freight Forwarding", desc: "Connect customer jobs, transport activity, operational updates and billing." },
  { img: "/img/sector-transit.webp", alt: "Cargo yard on a working quayside", kicker: "Bonded cargo",
    title: "Transit & Bonded Cargo", desc: "Keep cargo files, transport activity and commercial records connected." },
];

/* ── Section 12: capabilities, grouped rather than a flat wall (doc §15) ── */
const CAPABILITY_GROUPS = [
  { Icon: IconUsers, group: "Commercial", items: ["Customers", "Client contracts", "Jobs", "Charges"] },
  { Icon: IconFile, group: "Clearance", items: ["Clearance files", "Documents", "Workflow types", "Bond accounts"] },
  { Icon: IconTruck, group: "Fleet & transport", items: ["Vehicles", "Drivers", "Dispatch", "Trips", "Assignments"] },
  { Icon: IconFuel, group: "Operating costs", items: ["Fuel orders", "Fuel ledger", "Expenses", "Advances"] },
  { Icon: IconInvoice, group: "Finance", items: ["Invoicing", "Payments", "Receivables", "Cash & branches", "Payroll"] },
  { Icon: IconShield, group: "Administration", items: ["Users & roles", "Departments", "Branches", "Reporting"] },
];

/* ── Section 13: regional routes as storytelling, not a live map (doc §16) ── */
const ROUTES = [
  "Dar es Salaam → Dodoma", "Dar es Salaam → Lusaka", "Dar es Salaam → Kigali",
  "Dar es Salaam → Kampala", "Dar es Salaam → Nairobi",
];

/* ── Section 14: security (doc §18) ── */
const SECURITY = [
  { Icon: IconBuilding, title: "Private company environment", desc: "Each company operates in its own environment on its own subdomain, with its own isolated tenant database." },
  { Icon: IconShield, title: "Role-based access", desc: "Owner, administrator, staff and viewer roles, plus finance and head-of-department scopes, control what each team member can see and manage." },
  { Icon: IconGrid, title: "Company data protection", desc: "Operational and financial information belongs to your company. Nothing is shared with another workspace." },
  { Icon: IconClock, title: "Your data stays yours", desc: "Your workspace and its records remain yours. Nothing is deleted without your request." },
];

/* ── Section 15: onboarding (doc §19) ── */
const ONBOARDING = [
  { n: "1", title: "Create your company", desc: "Set up the organization and your first users. Your workspace is provisioned automatically." },
  { n: "2", title: "Add your operation", desc: "Add clients, vehicles, drivers and the business information you work with daily." },
  { n: "3", title: "Start with today's jobs", desc: "You don't need to rebuild your entire operational history before you start using it." },
  { n: "4", title: "Bring the team in", desc: "Create roles and departments so operations, clearing, fleet and finance work from the same system." },
  { n: "5", title: "Get onboarding support", desc: "Talk to us while you set up. We'll help you get your first jobs, trips and invoices in." },
];

/* ── Section 17: pricing (doc §21) ── */
const PLANS = [
  { code: "essential", name: "Essential", price: "TZS 60,000", per: "/month", desc: "For smaller logistics businesses moving away from spreadsheets.", features: ["Up to 3 team members", "Clients, fleet and trips", "Clearance files", "Invoicing"] },
  { code: "operations", name: "Operations", price: "TZS 120,000", per: "/month", desc: "For active logistics teams managing daily jobs across departments.", features: ["Up to 15 team members", "Everything in Essential", "Fuel and expense tracking", "Receivables and ageing", "Departments and roles"], featured: true },
  { code: "enterprise", name: "Enterprise", price: "Custom", per: "", desc: "For larger, high-volume or multi-branch logistics businesses.", features: ["Unlimited team members", "Everything in Operations", "Multi-branch and cash control", "Priority support", "Guided onboarding"] },
];

/* ── Section 18: FAQ (doc §22) — answers reflect what the platform does today ── */
const FAQ = [
  { q: "What type of logistics companies can use Shehena?", a: "Clearing and forwarding agents, transport and haulage operators, freight forwarders, and transit or bonded cargo operators. It suits companies running clearing, transport, or both together." },
  { q: "Can we manage both clearing and transport in the same system?", a: "Yes. Clearance files and trips live in the same workspace and both connect to the same client, job and invoice records, so a job that is cleared and then hauled stays one continuous record." },
  { q: "Can we move across from Excel?", a: "You start by entering your current clients, vehicles and drivers, then run today's jobs in Shehena — you don't need to re-key your entire history first. There is no self-serve spreadsheet import yet; talk to us during onboarding and we'll help you get your core records in." },
  { q: "Can multiple branches use the same workspace?", a: "Yes. Branches, branch transactions, daily balances and branch-level cash control are part of the platform, so a multi-branch operation works from one company workspace." },
  { q: "Can different departments have different permissions?", a: "Yes. Team members are assigned an owner, administrator, staff or viewer role, and departments plus finance and head-of-department scopes control what each person can open and change." },
  { q: "Can finance see different information from operations?", a: "Yes. Finance and cashier scopes gate the invoicing, payments, payroll and cash screens separately from the operational ones, so an operations user does not automatically see company financials." },
  { q: "Do we need an internal IT team?", a: "No. Registration provisions your workspace, subdomain, database and first administrator account automatically. There are no servers to run and nothing to install." },
  { q: "How long does setup take?", a: "Creating the company takes a couple of minutes. How quickly you are running day to day depends on how much of your fleet, client and driver information you add up front." },
  { q: "Is our company data private?", a: "Yes. Every workspace runs on its own isolated database schema rather than a shared table filtered by company. Another company's staff cannot reach your records." },
  { q: "Does Shehena track vehicles by GPS?", a: "No. Shehena records the operational status of a trip and vehicle as your team updates it — assigned, loading, in transit, delivered. It is not a GPS telematics system and does not show a live map." },
  { q: "What happens as our company grows?", a: "Move between plans as your team and volume grow. Departments, branches, roles and multi-user access are already part of the platform, so growing does not mean changing system." },
];

export default function Home() {
  const router = useRouter();
  const access = useAuth((s) => s.access);
  const [redirecting, setRedirecting] = useState(false);
  /* The header sits transparent over the hero photograph and only takes on a
     solid ground once it has left it, so the photo is not clipped by a white
     bar at the top of the page. */
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!subdomain()) return;
    setRedirecting(true);
    router.replace(access ? "/dashboard" : "/login");
  }, [access, router]);

  if (redirecting) return null;

  return (
    <div className="marketing bg-white text-ink-700">
      {/* ══ 01 · Navigation ══════════════════════════════════ */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled ? "marketing-header border-b border-ink-200/70 backdrop-blur-md" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent-500 text-lg font-extrabold text-[var(--color-cta-fg)]">S</div>
            <span className={`font-display text-lg font-extrabold ${scrolled ? "text-ink-900" : "text-white"}`}>
              Shehe<span className="text-accent-500">na</span>
            </span>
          </Link>
          <nav className={`hidden items-center gap-7 text-sm font-semibold lg:flex ${scrolled ? "text-ink-600" : "text-white/80"}`}>
            <a href="#product" className="hover:text-accent-500">Product</a>
            <a href="#workflow" className="hover:text-accent-500">How it works</a>
            <a href="#solutions" className="hover:text-accent-500">Solutions</a>
            <a href="#pricing" className="hover:text-accent-500">Pricing</a>
            <a href="#faq" className="hover:text-accent-500">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/login" className={`hidden text-sm font-semibold sm:block ${scrolled ? "text-ink-600 hover:text-brand-600" : "text-white/80 hover:text-white"}`}>
              Sign in
            </Link>
            <Link href="/register" className="btn-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold">
              Start free <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ══ 02 · Hero ════════════════════════════════════════
          Full-bleed photography carries the atmosphere; the product screen
          below carries the proof. Neither alone was enough — the screen-only
          version read as a spec sheet, and a photo-only hero would say
          nothing about what the software does. */}
      <section className="relative isolate overflow-hidden bg-ink-950">
        <Image
          src="/img/hero-port.webp"
          alt="Container terminal seen from the air, stacked rows of freight containers between gantry cranes"
          fill
          priority
          sizes="100vw"
          className="absolute inset-0 -z-20 object-cover"
        />
        <div className="photo-scrim absolute inset-0 -z-10" aria-hidden />
        <div className="grain absolute inset-0 -z-10" aria-hidden />

        <div className="relative mx-auto max-w-5xl px-6 pb-20 pt-36 text-center sm:pt-44">
          <div className="flex justify-center">
            <Eyebrow onDark>The operating system for logistics companies</Eyebrow>
          </div>
          <h1 className="display-poster mx-auto mt-7 max-w-4xl text-[2.75rem] text-white sm:text-6xl lg:text-[4.5rem]">
            Run your logistics company
            <br className="hidden sm:block" /> from <span className="text-accent-500">one system.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-ondark/85">
            Clients, clearing files, fleet, trips, fuel, invoices and payments &mdash; connected in one
            platform built for clearing, forwarding and transport businesses.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-cta inline-flex w-full items-center justify-center gap-2 rounded-xl px-8 py-4 text-base font-bold sm:w-auto">
              Start free <IconArrowRight className="h-4 w-4" />
            </Link>
            <a href="#workflow" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm hover:bg-white/20 sm:w-auto">
              See how it works
            </a>
          </div>
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-ondark/75">
            {["No credit card required", "Setup in minutes", "Your own private environment"].map((m) => (
              <li key={m} className="inline-flex items-center gap-1.5">
                <IconCheck className="h-3.5 w-3.5 text-accent-400" />{m}
              </li>
            ))}
          </ul>
        </div>

        {/* Corridor ticker. A static centred row of five route names looked
            like placeholder copy; moving it makes the strip read as traffic. */}
        <div className="relative border-y border-white/10 bg-black/25 py-4">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {ROUTES.map((r) => (
                  <span key={r} className="caps flex items-center gap-8 whitespace-nowrap px-8 text-[11px] text-ondark/70">
                    {r}
                    <span className="h-1 w-1 rounded-full bg-accent-500" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Gutter the overlapping product frame drops into. */}
        <div className="h-24 sm:h-32" aria-hidden />
      </section>

      {/* ══ 02b · Product proof, overlapping the hero ════════ */}
      <section className="relative flow-root bg-white pb-24">
        <div className="relative z-10 mx-auto -mt-28 max-w-6xl px-6">
          <div className="relative min-w-0">
            <AppFrame label="acme.shehena.co.tz/dashboard">
              <div className="grid grid-cols-2 gap-3 border-b border-ink-100 bg-ink-50/50 p-4 lg:grid-cols-4">
                <StatTile value="18" label="Active trips" />
                <StatTile value="7" label="Available" />
                <StatTile value="12" label="Open files" />
                <StatTile value="TZS 8.6M" label="Overdue" tone="accent" />
              </div>
              <MockTable
                head={["Trip", "Route", "Vehicle", "Status"]}
                rows={[
                  ["TRP-1042", "Dar es Salaam → Lusaka", "T 843 ABC", <StatusChip key="a">In transit</StatusChip>],
                  ["TRP-1039", "Dar es Salaam → Dodoma", "T 507 KLM", <StatusChip key="b" tone="warn">Loading</StatusChip>],
                  ["TRP-1036", "Dar es Salaam → Kampala", "T 118 QRS", <StatusChip key="c" tone="good">Delivered</StatusChip>],
                ]}
              />
            </AppFrame>

            <div className="absolute -right-4 -top-8 hidden w-52 rounded-2xl border border-ink-200 bg-white p-4 shadow-[var(--shadow-lift)] xl:block">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Clearance #SH-0421</div>
              <div className="mt-1.5 font-bold text-ink-900">Customs review</div>
              <div className="mt-1 text-[11px] text-ink-400">Updated 4 min ago</div>
            </div>
            <div className="absolute -bottom-10 -left-5 hidden w-52 rounded-2xl border border-ink-200 bg-white p-4 shadow-[var(--shadow-lift)] sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Outstanding invoices</div>
              <div className="mt-1.5 text-2xl font-extrabold tabular text-accent-600">TZS 18.3M</div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 03 · Business type strip ═════════════════════════ */}
      <section className="border-y border-ink-200 bg-ink-50 py-16">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <h2 className="text-2xl text-ink-900 sm:text-3xl">Built for the businesses moving East Africa.</h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
            {BUSINESS_TYPES.map((b, i) => (
              <span key={b} className="inline-flex items-center gap-4">
                <span className="caps text-xs text-ink-600">{b}</span>
                {i < BUSINESS_TYPES.length - 1 && <span aria-hidden className="h-1 w-1 rounded-full bg-accent-500" />}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 04 · Problem ═════════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          eyebrow="The problem"
          title="Your logistics company has outgrown spreadsheets."
          sub="Most logistics companies already run a complete operation — it is just spread across five places that never talk to each other."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FRAGMENTS.map((f) => (
            <div key={f.tool} className="rounded-2xl border border-dashed border-ink-300 bg-ink-50/60 p-5">
              <div className="font-display text-base font-extrabold text-ink-800">{f.tool}</div>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{f.what}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center">
          <svg viewBox="0 0 24 40" className="h-10 w-6 text-ink-300" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
            <path d="M12 2v32M5 27l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="relative isolate mt-4 w-full overflow-hidden rounded-3xl px-8 py-16 text-center">
            <Image
              src="/img/texture-containers.webp"
              alt=""
              aria-hidden
              fill
              sizes="(min-width: 1024px) 72rem, 100vw"
              className="absolute inset-0 -z-20 object-cover"
            />
            <div className="photo-scrim-even absolute inset-0 -z-10" aria-hidden />
            <div className="grain absolute inset-0 -z-10" aria-hidden />
            <div className="display-poster relative text-4xl text-white sm:text-5xl">SHEHENA</div>
            <p className="relative mt-4 text-lg font-semibold text-accent-400">One connected logistics operation.</p>
          </div>
        </div>
      </section>

      {/* ══ 05 · Transformation ══════════════════════════════ */}
      <section className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            eyebrow="Before and after"
            title="One operation. One source of truth."
            sub="The same five questions get asked in every logistics office every day. The difference is where the answer comes from."
          />
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 lg:grid-cols-2">
            <div className="bg-white">
              <div className="border-b border-ink-200 px-7 py-4 text-xs font-bold uppercase tracking-wide text-ink-400">
                Without {PLATFORM_NAME}
              </div>
              <ul className="divide-y divide-ink-100">
                {BEFORE_AFTER.map((r) => (
                  <li key={r.q} className="px-7 py-5">
                    <div className="font-semibold text-ink-800">{r.q}</div>
                    <div className="mt-1 text-sm text-ink-500">{r.before}</div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-deep-600">
              <div className="border-b border-white/10 px-7 py-4 text-xs font-bold uppercase tracking-wide text-accent-400">
                With {PLATFORM_NAME}
              </div>
              <ul className="divide-y divide-white/10">
                {BEFORE_AFTER.map((r) => (
                  <li key={r.after} className="flex items-start gap-3 px-7 py-5">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
                    <div>
                      <div className="font-semibold text-white">{r.after}</div>
                      <div className="mt-1 text-sm text-ondark/70">{r.afterDetail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 06 · End-to-end workflow ═════════════════════════ */}
      <section id="workflow" className="relative overflow-hidden py-24">
        <div className="dot-grid absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-6">
          <SectionHead
            eyebrow="The connected job"
            title="From customer request to payment, everything stays connected."
            sub="A job is not seven separate records in seven separate tools. It is one thread that runs from the customer's call to the money landing in your account."
          />

          <div className="relative mt-16">
            {/* The dotted route line linking every stage */}
            <div className="route-line absolute left-0 right-0 top-[34px] hidden h-0.5 xl:block" aria-hidden />
            <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 xl:gap-4">
              {WORKFLOW.map((s) => (
                <li key={s.n} className="relative">
                  <div className="flex justify-center xl:justify-start">
                    <IconBadge tone="brand" className="bg-white">
                      <s.Icon className="h-5 w-5" />
                    </IconBadge>
                  </div>
                  <div className="mt-6 rounded-2xl border border-ink-200 bg-white p-5 shadow-[var(--shadow-card)]">
                    <div className="font-display text-xs font-extrabold tracking-widest text-accent-500">STEP {s.n}</div>
                    <h3 className="mt-2 text-[15px] font-bold leading-snug text-ink-900">{s.title}</h3>
                    <ul className="mt-3 space-y-1.5">
                      {s.items.map((it) => (
                        <li key={it} className="flex items-center gap-2 text-[13px] text-ink-500">
                          <span className="h-1 w-1 shrink-0 rounded-full bg-brand-300" />{it}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ══ 07 · Departments ═════════════════════════════════ */}
      <section className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            eyebrow="Company-wide"
            title="One operation. Every department connected."
            sub="Operations, clearing, fleet, finance and management each get the view they need — from the same records, updated once."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((d) => (
              <div key={d.name} className="rounded-2xl border border-ink-200 bg-white p-7 transition hover:border-brand-300 hover:shadow-[var(--shadow-card)]">
                <IconBadge tone="brand"><d.Icon className="h-5 w-5" /></IconBadge>
                <h3 className="mt-6 font-display text-lg font-extrabold text-ink-900">{d.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{d.desc}</p>
              </div>
            ))}
            <div className="flex flex-col justify-center rounded-2xl border border-brand-200 bg-brand-50 p-7">
              <p className="font-display text-xl font-extrabold leading-snug text-brand-700">
                Everyone works from the same operational data.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 08 · Live product showcase ═══════════════════════ */}
      <section id="product" className="relative overflow-hidden bg-deep-800 py-24">
        <div className="dot-grid-dark absolute inset-0 opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-6">
          <SectionHead
            onDark
            eyebrow="Live operations"
            title="Your entire operation. Live."
            sub="Know what is happening right now — across trips, trucks, clearance files and customer balances."
            className="mb-14"
          />
          <LiveOperations />
        </div>
      </section>

      {/* ══ 09 · Business outcomes ═══════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          eyebrow="Business outcomes"
          title="Turn operational visibility into better margins."
          sub="When operations move faster, cash follows."
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {OUTCOMES.map((o) => (
            <div key={o.title} className="rounded-2xl border border-ink-200 p-7 transition hover:border-accent-200 hover:bg-accent-50/30">
              <IconBadge tone="accent"><o.Icon className="h-5 w-5" /></IconBadge>
              <h3 className="mt-6 font-display text-lg font-extrabold text-ink-900">{o.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{o.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══ 10 · Management visibility ═══════════════════════ */}
      <section className="teal-band py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <div>
            <Eyebrow onDark>For owners and managers</Eyebrow>
            <h2 className="mt-5 text-3xl leading-[1.12] text-white sm:text-4xl">
              See the business without asking for an update.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ondark/80">
              {PLATFORM_NAME} turns daily logistics activity into a live view of operations, fleet
              activity and financial performance. Open it in the morning and understand what is
              happening across the company — without calling four people first.
            </p>
            <p className="mt-6 font-display text-xl font-extrabold text-accent-400">
              What&rsquo;s moving. What&rsquo;s waiting. What&rsquo;s owed.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm sm:grid-cols-3">
            {[
              { v: "18", l: "Active trips" }, { v: "7", l: "Trucks available" },
              { v: "12", l: "Open files" }, { v: "4", l: "In maintenance" },
              { v: "TZS 42.8M", l: "Receivables" }, { v: "TZS 8.6M", l: "Overdue" },
            ].map((m) => (
              <div key={m.l} className="rounded-xl bg-white/5 p-4">
                <div className="font-display text-xl font-extrabold tabular text-white">{m.v}</div>
                <div className="mt-1 text-[11px] font-medium text-ondark/70">{m.l}</div>
              </div>
            ))}
            <p className="col-span-full text-[11px] text-ondark/70">
              Illustrative management view. Sample figures, not customer data.
            </p>
          </div>
        </div>
      </section>

      {/* ══ 11 · Solutions ═══════════════════════════════════ */}
      <section id="solutions" className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          eyebrow="Solutions"
          title="Built around how logistics companies actually work."
          sub="The same platform, shaped to the operation you run."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {SOLUTIONS.map((sol) => (
            <PhotoCard
              key={sol.title}
              src={sol.img}
              alt={sol.alt}
              kicker={sol.kicker}
              title={sol.title}
              desc={sol.desc}
              className="aspect-[16/11]"
            />
          ))}
        </div>
      </section>

      {/* ══ 12 · Core capabilities ═══════════════════════════ */}
      <section className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            eyebrow="Capabilities"
            title="Everything connected behind the operation."
            sub="Every record below belongs to one workspace, and they reference each other rather than living in separate tools."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITY_GROUPS.map((g) => (
              <div key={g.group} className="rounded-2xl border border-ink-200 bg-white p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <g.Icon className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-base font-extrabold text-ink-900">{g.group}</h3>
                </div>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {g.items.map((it) => (
                    <li key={it} className="rounded-md bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-600">{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 13 · East Africa positioning ═════════════════════ */}
      <section className="relative isolate overflow-hidden bg-ink-950 py-24">
        <Image
          src="/img/band-corridor.webp"
          alt="Articulated truck running an open trunk road at dusk"
          fill
          sizes="100vw"
          className="absolute inset-0 -z-20 object-cover"
        />
        <div className="photo-scrim absolute inset-0 -z-10" aria-hidden />
        <div className="grain absolute inset-0 -z-10" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <div>
            <Eyebrow onDark>East Africa</Eyebrow>
            <h2 className="mt-5 text-3xl leading-[1.12] text-white sm:text-4xl">
              Logistics software built for how business moves in East Africa.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ondark/80">
              From local deliveries to cross-border freight, {PLATFORM_NAME} gives logistics teams one
              system to run the operation behind every shipment — priced and built for operators here,
              not adapted from somewhere else.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-7 backdrop-blur-md">
            <div className="caps text-[10px] text-accent-400">Corridors your team runs</div>
            <ul className="mt-5 space-y-4">
              {ROUTES.map((r) => {
                const [from, to] = r.split(" → ");
                return (
                  <li key={r} className="flex items-center gap-3 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-white/70" />
                    <span className="font-semibold text-white">{from}</span>
                    <span className="route-line-dark h-0.5 flex-1" aria-hidden />
                    <span className="font-semibold text-white">{to}</span>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-accent-500" />
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 border-t border-white/15 pt-4 text-xs text-ondark/70">
              Routes are recorded on the trip. {PLATFORM_NAME} is not a GPS tracking system and does not
              show a live map.
            </p>
          </div>
        </div>
      </section>

      {/* ══ 14 · Security ════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-deep-800 py-24">
        <div className="dot-grid-dark absolute inset-0 opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-6">
          <SectionHead
            onDark
            eyebrow="Security & reliability"
            title="Your business stays your business."
            sub="Your operational and financial records are yours, and they stay inside your own environment."
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2">
            {SECURITY.map((s) => (
              <div key={s.title} className="rounded-2xl border border-white/10 bg-white/5 p-7">
                <IconBadge tone="onDark"><s.Icon className="h-5 w-5" /></IconBadge>
                <h3 className="mt-6 font-display text-lg font-extrabold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ondark/70">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 15 · Onboarding ══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          eyebrow="Getting started"
          title="You don't need a six-month implementation."
          sub="You already have an operation. The point is to start running it here, not to rebuild it first."
        />
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {ONBOARDING.map((s) => (
            <li key={s.n} className="rounded-2xl border border-ink-200 p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-deep-600 font-display text-sm font-extrabold text-white">
                {s.n}
              </span>
              <h3 className="mt-5 font-bold leading-snug text-ink-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.desc}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 text-center">
          <Link href="/register" className="btn-cta inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-bold">
            Create your company <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ══ 17 · Pricing ═════════════════════════════════════ */}
      <section id="pricing" className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            eyebrow="Pricing"
            title="Start small. Scale when your operation does."
            sub="Every plan runs in your own private workspace on its own subdomain. Move up when your team and volume do."
          />
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.code}
                className={`relative flex flex-col rounded-2xl border p-7 ${
                  p.featured
                    ? "border-brand-600 bg-white shadow-[var(--shadow-lift)] lg:-my-2 lg:py-9"
                    : "border-ink-200 bg-white"
                }`}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-ink-900">
                    Most chosen
                  </span>
                )}
                <h3 className="font-display text-lg font-extrabold text-ink-900">{p.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{p.desc}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-extrabold tabular text-ink-900">{p.price}</span>
                  <span className="text-sm text-ink-400">{p.per}</span>
                </div>
                <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`mt-8 block rounded-xl px-4 py-3 text-center text-sm font-bold ${
                    p.featured ? "btn-cta" : "border border-brand-600 text-brand-700 hover:bg-brand-50"
                  }`}
                >
                  {p.code === "enterprise" ? "Talk to us" : `Start with ${p.name}`}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-ink-400">
            Prices in Tanzanian shillings. No card required to start.
          </p>
        </div>
      </section>

      {/* ══ 18 · FAQ ═════════════════════════════════════════ */}
      <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
        <SectionHead eyebrow="FAQ" title="Questions logistics companies ask." />
        <div className="mt-12 space-y-3">
          {FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}
        </div>
      </section>

      {/* ══ 19 · Final CTA ═══════════════════════════════════ */}
      <section className="relative isolate overflow-hidden bg-ink-950 py-32 text-center">
        <Image
          src="/img/cta-ship.webp"
          alt="Loaded container vessel standing off the coast"
          fill
          sizes="100vw"
          className="absolute inset-0 -z-20 object-cover"
        />
        <div className="photo-scrim-even absolute inset-0 -z-10" aria-hidden />
        <div className="grain absolute inset-0 -z-10" aria-hidden />
        <div className="relative mx-auto max-w-2xl px-6">
          <h2 className="display-poster text-4xl text-white sm:text-6xl">
            Tomorrow&rsquo;s operation can run differently.
          </h2>
          <p className="mt-5 text-lg text-ondark/80">
            Give your team one place to see what&rsquo;s moving, what&rsquo;s waiting and what&rsquo;s owed.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-cta inline-flex w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-base font-bold sm:w-auto">
              Start free <IconArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/login" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-8 py-3.5 text-base font-semibold text-white hover:bg-white/10 sm:w-auto">
              Sign in
            </Link>
          </div>
          <p className="mt-5 text-sm text-ondark/70">No credit card required</p>
        </div>
      </section>

      {/* ══ Footer ═══════════════════════════════════════════ */}
      <footer className="border-t border-ink-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent-500 text-sm font-extrabold text-[var(--color-cta-fg)]">S</div>
                <span className="font-display font-extrabold text-ink-900">Shehe<span className="text-accent-500">na</span></span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-500">
                Everything behind every shipment. The operating system for logistics companies.
              </p>
            </div>
            <nav className="flex flex-wrap gap-x-10 gap-y-3 text-sm font-medium text-ink-600">
              <a href="#product" className="hover:text-brand-600">Product</a>
              <a href="#workflow" className="hover:text-brand-600">How it works</a>
              <a href="#solutions" className="hover:text-brand-600">Solutions</a>
              <a href="#pricing" className="hover:text-brand-600">Pricing</a>
              <a href="#faq" className="hover:text-brand-600">FAQ</a>
              <Link href="/login" className="hover:text-brand-600">Sign in</Link>
            </nav>
          </div>
          <p className="mt-10 border-t border-ink-100 pt-6 text-sm text-ink-400">
            &copy; {new Date().getFullYear()} {PLATFORM_NAME}. Run the operation. See the business.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-xl border transition ${open ? "border-brand-300 bg-brand-50/40" : "border-ink-200"}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink-800"
      >
        {q}
        <span
          className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-lg leading-none transition-transform ${
            open ? "rotate-45 bg-accent-500 text-ink-900" : "bg-ink-100 text-ink-500"
          }`}
        >
          +
        </span>
      </button>
      {open && <p className="px-5 pb-5 text-sm leading-relaxed text-ink-600">{a}</p>}
    </div>
  );
}
