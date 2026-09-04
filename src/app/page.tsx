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
  IconCash, IconCard, IconClock, IconGrid, IconTrend,
} from "@/components/icons";
import { PLATFORM_NAME } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { FloatingContainer } from "@/components/marketing/FloatingContainer";
import { SectionHead, IconBadge, PhotoCard, CtaButton, GhostButton } from "@/components/marketing/ui";
import { LiveOperations } from "@/components/marketing/ProductViews";
import { organizationSchema, safeJsonLd, softwareSchema } from "@/lib/seo";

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
  { q: "“Who approved this cash payment?”", before: "Search chats, vouchers and paper files.", after: "Cash audit trail", afterDetail: "Request, approval and payment stay connected." },
  { q: "“Which customers haven’t paid?”", before: "Ask finance or open another spreadsheet.", after: "Outstanding invoices", afterDetail: "Available from the finance view." },
];

/* ── Section 07: departments (doc §10) ── */
const DEPARTMENTS = [
  { Icon: IconLayers, name: "Operations", desc: "Manage jobs, trips, assignments and daily operational activity.", href: "/transport-management-system" },
  { Icon: IconFile, name: "Clearing", desc: "Manage customs files, documentation, clearance progress and responsibilities.", href: "/clearing-forwarding-software" },
  { Icon: IconTruck, name: "Fleet", desc: "Manage vehicles, drivers, availability, maintenance and fuel.", href: "/fleet-management-software" },
  { Icon: IconCash, name: "Cash Management", desc: "Control requests, approvals, payments, deposits and branch balances with a clear audit trail." },
  { Icon: IconInvoice, name: "Finance", desc: "Manage invoicing, receivables, customer balances and payments.", href: "/logistics-invoicing-software" },
  { Icon: IconTrend, name: "Management", desc: "See company-wide operational and financial performance." },
];

/* ── Section 09: business outcomes (doc §13) ── */
const OUTCOMES = [
  { Icon: IconInvoice, title: "Invoice faster", desc: "Completed work can flow directly into billing instead of waiting for month-end reconciliation." },
  { Icon: IconTruck, title: "Reduce idle assets", desc: "Know which vehicles are available, assigned, in transit or under maintenance." },
  { Icon: IconFuel, title: "Control fuel spend", desc: "Track fuel consumption and operational costs by vehicle or trip." },
  { Icon: IconCash, title: "Control cash and collect sooner", desc: "Approve operational spending, reconcile deposits and see unpaid customer balances clearly." },
  { Icon: IconUsers, title: "Reduce operational dependency", desc: "Information lives in the system, not only in individual phones, notebooks or spreadsheets." },
  { Icon: IconReport, title: "Make better decisions", desc: "Management works from one reliable operational picture." },
];

/* ── Section 11: solutions by business type (doc §14) ── */
const SOLUTIONS = [
  { img: "/img/sector-clearing.webp", alt: "Container terminal seen from above", kicker: "Customs & documentation",
    title: "Clearing & Forwarding", desc: "Manage customs files, documentation and clearance progress without chasing updates.", href: "/clearing-forwarding-software" },
  { img: "/img/sector-transport.webp", alt: "Haulage truck on a trunk road at dusk", kicker: "Vehicles & drivers",
    title: "Transport & Haulage", desc: "Know where vehicles are assigned, what is active and where capacity is available.", href: "/transport-management-system" },
  { img: "/img/sector-forwarding.webp", alt: "Containers laid out across a shipping terminal", kicker: "Jobs & billing",
    title: "Freight Forwarding", desc: "Connect customer jobs, transport activity, operational updates and billing.", href: "/freight-forwarding-software" },
  { img: "/img/sector-transit.webp", alt: "Cargo yard on a working quayside", kicker: "Bonded cargo",
    title: "Transit & Bonded Cargo", desc: "Keep cargo files, transport activity and commercial records connected.", href: "/clearing-forwarding-software" },
];

/* ── Section 12: capabilities, grouped rather than a flat wall (doc §15) ── */
const CAPABILITY_GROUPS = [
  { Icon: IconUsers, group: "Commercial", items: ["Customers", "Client contracts", "Jobs", "Charges"] },
  { Icon: IconFile, group: "Clearance", items: ["Clearance files", "Documents", "Workflow types", "Bond accounts"] },
  { Icon: IconTruck, group: "Fleet & transport", items: ["Vehicles", "Drivers", "Dispatch", "Trips", "Assignments"] },
  { Icon: IconFuel, group: "Operating costs", items: ["Fuel orders", "Fuel ledger", "Expenses", "Advances"] },
  { Icon: IconCash, group: "Cash management", items: ["Cash requests", "Approval levels", "Payments", "Deposits", "Branch balances"] },
  { Icon: IconInvoice, group: "Finance", items: ["Invoicing", "Customer payments", "Receivables", "Payroll", "Loans & advances"] },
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

/* ── Section 18: FAQ (doc §22); answers reflect what the platform does today ── */
const FAQ = [
  { q: "What type of logistics companies can use Shehena?", a: "Clearing and forwarding agents, transport and haulage operators, freight forwarders, and transit or bonded cargo operators. It suits companies running clearing, transport, or both together." },
  { q: "Can we manage both clearing and transport in the same system?", a: "Yes. Clearance files and trips live in the same workspace and both connect to the same client, job and invoice records, so a job that is cleared and then hauled stays one continuous record." },
  { q: "Can we move across from Excel?", a: "You start by entering your current clients, vehicles and drivers, then run today's jobs in Shehena. You don't need to re-key your entire history first. There is no self-serve spreadsheet import yet; talk to us during onboarding and we'll help you get your core records in." },
  { q: "Can multiple branches use the same workspace?", a: "Yes. Branches, branch transactions, daily balances and branch-level cash control are part of the platform, so a multi-branch operation works from one company workspace." },
  { q: "Can different departments have different permissions?", a: "Yes. Team members are assigned an owner, administrator, staff or viewer role, and departments plus finance and head-of-department scopes control what each person can open and change." },
  { q: "Can finance see different information from operations?", a: "Yes. Finance and cashier scopes gate the invoicing, payments, payroll and cash screens separately from the operational ones, so an operations user does not automatically see company financials." },
  { q: "Do we need an internal IT team?", a: "No. Registration provisions your workspace, subdomain, database and first administrator account automatically. There are no servers to run and nothing to install." },
  { q: "How long does setup take?", a: "Creating the company takes a couple of minutes. How quickly you are running day to day depends on how much of your fleet, client and driver information you add up front." },
  { q: "Is our company data private?", a: "Yes. Every workspace runs on its own isolated database schema rather than a shared table filtered by company. Another company's staff cannot reach your records." },
  { q: "Does Shehena track vehicles by GPS?", a: "No. Shehena records the operational status of a trip and vehicle as your team updates it: assigned, loading, in transit, delivered. It is not a GPS telematics system and does not show a live map." },
  { q: "What happens as our company grows?", a: "Move between plans as your team and volume grow. Departments, branches, roles and multi-user access are already part of the platform, so growing does not mean changing system." },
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

  /* The wrapper below uses overflow-x-clip rather than -hidden on purpose:
     `overflow-x: hidden` computes overflow-y to `auto`, which makes the
     wrapper the scrollport for any descendant with position:sticky. The
     header then sticks to a box that never scrolls, i.e. not at all.
     `clip` guards against sideways overflow without creating a scroll
     container. */
  return (
    <div className="marketing overflow-x-clip bg-white text-ink-700">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd([organizationSchema, softwareSchema]) }}
      />
      {/* ══ 01 · Navigation ══════════════════════════════════
          The rule sits on the inner container rather than the header, so it
          stops at the content column the way the reference layout does. */}
      <header className="marketing-header sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-8 border-b border-ink-200 py-5">
            <Link href="/" aria-label="Shehena home">
              <Logo className="h-7 sm:h-8" />
            </Link>
            <nav className="ml-auto hidden items-center gap-8 text-sm font-semibold text-ink-700 lg:flex">
              <a href="#product" className="hover:text-accent-600">Product</a>
              <a href="#workflow" className="hover:text-accent-600">How it works</a>
              <a href="#solutions" className="hover:text-accent-600">Solutions</a>
              <a href="#pricing" className="hover:text-accent-600">Pricing</a>
              <a href="#faq" className="hover:text-accent-600">FAQ</a>
            </nav>
            <div className="ml-auto flex items-center gap-3 lg:ml-10">
              <Link href="/login" className="hidden text-sm font-semibold text-ink-600 hover:text-brand-600 sm:block">
                Sign in
              </Link>
              <CtaButton href="/register" size="md">Start free</CtaButton>
            </div>
          </div>
        </div>
      </header>

      <main>

      {/* ══ 02 · Banner + the job it carries ═════════════════
          A clean white banner: the headline and the container are the only
          two things on it. The photograph that used to sit behind this was
          competing with the drawing rather than supporting it. */}
      <section id="workflow" className="relative flow-root bg-white">
        <div className="mx-auto max-w-6xl px-6 pt-16 text-center sm:pt-24">
          <h1 className="display-poster mx-auto max-w-4xl text-[2.75rem] text-brand-600 sm:text-6xl lg:text-7xl">
            Run your logistics company
            <span className="mt-2 block text-accent-500 sm:mt-4">from one system.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-3xl text-base leading-relaxed text-ink-600 sm:text-lg">
            Manage clients, clearing files, fleet, trips, fuel, operational cash, invoices and payments in one connected
            system built for logistics businesses.
          </p>

          {/* Control row. The reference puts a pickup/destination lookup here;
              there is no rating or tracking engine behind this product, so a
              pair of location fields would be a dead form (doc §31.2). Same
              silhouette, real destinations. Stacks full-width below 768px and
              drops the arrow there, where the header already carries the CTA. */}
          <div className="mt-10 flex w-full flex-col items-stretch gap-2.5 sm:mt-12 md:flex-row md:flex-wrap md:items-center md:justify-center">
            <a
              href="#product"
              className="group inline-flex min-h-13 w-full items-center justify-between rounded-xl border border-brand-700 bg-brand-700 px-5 text-sm font-semibold text-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-[var(--shadow-lift)] active:translate-y-0 active:bg-brand-800 motion-reduce:transform-none motion-reduce:transition-none md:w-[12.5rem] md:border-field-border md:bg-white md:text-ink-700 md:shadow-none md:hover:border-brand-600 md:hover:bg-white md:hover:text-brand-700"
            >
              Explore the platform
              <IconGrid className="h-4 w-4 text-white/80 transition-all duration-300 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none md:text-ink-400 md:group-hover:text-brand-600" />
            </a>
            <a
              href="#pricing"
              className="group inline-flex min-h-13 w-full items-center justify-between rounded-xl border border-brand-300 bg-brand-50 px-5 text-sm font-semibold text-brand-800 shadow-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-brand-600 hover:bg-brand-100 hover:text-brand-800 hover:shadow-[var(--shadow-lift)] active:translate-y-0 active:bg-brand-200 motion-reduce:transform-none motion-reduce:transition-none md:w-[12.5rem] md:border-field-border md:bg-white md:text-ink-700 md:shadow-none md:hover:bg-white md:hover:text-brand-700"
            >
              Plans for your team
              <IconCard className="h-4 w-4 text-brand-600 transition-all duration-300 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none md:text-ink-400 md:group-hover:text-brand-600" />
            </a>
            <Link
              href="/register"
              aria-label="Start free"
              className="group hidden h-13 w-13 place-items-center rounded-xl bg-brand-600 text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-[var(--shadow-lift)] motion-reduce:transform-none motion-reduce:transition-none md:grid"
            >
              <IconArrowRight className="h-5 w-5 transition-transform duration-300 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none" />
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-[1400px] px-5 sm:px-6">
          <div className="relative z-10 mx-auto mt-12 w-full max-w-[900px] sm:mt-14">
            <FloatingContainer className="w-full" />
          </div>
        </div>

        {/* Dark panel the container breaks into. */}
        <div className="mx-auto max-w-[1400px] px-5 sm:px-6">
          <div className="relative -mt-[14%] overflow-hidden rounded-[2rem] bg-ink-950 px-6 pb-12 pt-[22%] sm:-mt-[14%] sm:rounded-[3.25rem] sm:px-10 sm:pb-16 sm:pt-[16%] lg:px-16">
            <div className="dot-grid-dark absolute inset-0 opacity-30" aria-hidden />

            {/* Sector strip. The reference runs client logos here; we have no
                verified customer to name, so it names the businesses the
                platform is built for instead (doc §6). */}
            <div className="relative flex flex-wrap items-center justify-center gap-x-4 gap-y-3 border-b border-white/10 pb-10">
              {BUSINESS_TYPES.map((b, i) => (
                <span key={b} className="inline-flex items-center gap-4">
                  <span className="caps text-[11px] text-ondark/70">{b}</span>
                  {i < BUSINESS_TYPES.length - 1 && <span aria-hidden className="h-1 w-1 rounded-full bg-accent-500" />}
                </span>
              ))}
            </div>

            <div className="relative mt-12 grid items-center gap-10 lg:grid-cols-[0.9fr_1fr] lg:gap-16">
              <div className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-2xl">
                <Image
                  src="/img/sector-transit.webp"
                  alt="Cargo yard on a working quayside"
                  width={1200}
                  height={900}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2 className="display-poster text-3xl text-white sm:text-5xl">
                  <span className="text-accent-500">One job file</span> holds
                  <br className="hidden sm:block" /> the whole shipment.
                </h2>
                <p className="mt-6 max-w-xl leading-relaxed text-ondark/80">
                  Clients, clearing files, fleet, trips, fuel, invoices and payments stay connected
                  in one platform built for clearing, forwarding and transport businesses. The whole
                  shipment remains one continuous record from first instruction to final payment.
                </p>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <CtaButton href="/register" arrow>Start free</CtaButton>
                  <GhostButton href="#product" tone="onDark">See the product</GhostButton>
                </div>
              </div>
            </div>

            {/* Corridor ticker. */}
            <div className="relative mt-14 border-t border-white/10 pt-8">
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
          </div>
        </div>
        <div className="h-24" aria-hidden />
      </section>

      {/* ══ 04 · Problem ═════════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          title="Your logistics company has outgrown spreadsheets."
          sub="Most logistics companies already run a complete operation, but it is spread across five places that never talk to each other."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FRAGMENTS.map((f) => (
            <div key={f.tool} className="rounded-2xl border border-dashed border-ink-300 bg-ink-50/60 p-6">
              <div className="font-display text-base font-extrabold text-ink-800">{f.tool}</div>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{f.what}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══ 05 · Transformation ══════════════════════════════ */}
      <section className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            title="One operation. One source of truth."
            sub="The same five questions get asked in every logistics office every day, and every department needs the answer. In Shehena they all come from the same records, updated once."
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
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((d) => (
              <div key={d.name} className="lift rounded-2xl border border-ink-200 bg-white p-7">
                <IconBadge tone="brand"><d.Icon className="h-5 w-5" /></IconBadge>
                <h3 className="mt-6 font-display text-lg font-extrabold text-ink-900">{d.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{d.desc}</p>
                {"href" in d && d.href && (
                  <Link href={d.href} className="mt-4 inline-flex text-sm font-semibold text-brand-700 hover:text-accent-700">
                    Explore {d.name.toLowerCase()} software
                  </Link>
                )}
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
            title="Your entire operation. Live."
            sub="Know what is happening right now across trips, trucks, clearance files and customer balances."
            className="mb-14"
          />
          <LiveOperations />
        </div>
      </section>

      {/* ══ 09 · Business outcomes ═══════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          title="Turn operational visibility into better margins."
          sub="When operations move faster, cash follows."
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {OUTCOMES.map((o) => (
            <div key={o.title} className="lift rounded-2xl border border-ink-200 bg-white p-7">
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
            <h2 className="text-3xl leading-[1.12] text-white sm:text-4xl">
              See the business without asking for an update.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ondark/80">
              {PLATFORM_NAME} turns daily logistics activity into a live view of operations, fleet
              activity and financial performance. Open it in the morning and understand what is
              happening across the company without calling four people first.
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
              href={sol.href}
              className="aspect-[16/11]"
            />
          ))}
        </div>
      </section>

      {/* ══ 12 · Core capabilities ═══════════════════════ */}
      {/* Set as a typographic index, not cards. It sits between the solution
          photographs above and the corridor photograph below, so the page
          needs a quiet breath here; anything boxed or gridded read as a
          spreadsheet, which is what the product replaces. */}
      <section className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            title="Everything connected behind the operation."
            sub="Every record belongs to one workspace, and they reference each other rather than living in separate tools."
          />

          <div className="mt-16 border-t border-ink-200">
            {CAPABILITY_GROUPS.map((g) => (
              <div
                key={g.group}
                className="group grid items-baseline gap-x-12 gap-y-2 border-b border-ink-200 py-9 md:grid-cols-[minmax(0,15rem)_1fr]"
              >
                <h3 className="flex items-center gap-3.5 font-display text-xl font-extrabold tracking-tight text-ink-900 transition-colors duration-300 group-hover:text-brand-600">
                  <g.Icon className="h-5 w-5 shrink-0 text-brand-400 transition-colors duration-300 group-hover:text-accent-500" />
                  {g.group}
                </h3>
                <p className="text-[15px] leading-[1.9] text-ink-500 transition-colors duration-300 group-hover:text-ink-700">
                  {g.items.join("   ·   ")}
                </p>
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
            <h2 className="text-3xl leading-[1.12] text-white sm:text-4xl">
              Logistics software built for how business moves in East Africa.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ondark/80">
              From local deliveries to cross-border freight, {PLATFORM_NAME} gives logistics teams one
              system to run the operation behind every shipment, priced and built for operators here,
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
      <section className="bg-white px-5 py-24 sm:px-6">
        <div className="relative isolate mx-auto min-h-[650px] max-w-7xl overflow-hidden rounded-[2.5rem] bg-ink-950 shadow-[var(--shadow-lift)] lg:min-h-[540px] lg:rounded-[4rem]">
          <Image
            src="/img/cta-ship.webp"
            alt="Container ship at sea"
            fill
            sizes="(min-width: 1280px) 1280px, 96vw"
            className="absolute inset-0 -z-30 object-cover object-[38%_center] grayscale"
          />
          <div className="absolute inset-0 -z-20 bg-gradient-to-r from-black/80 via-black/55 to-black/35" aria-hidden />
          <div className="grain absolute inset-0 -z-10 opacity-30" aria-hidden />

          <div className="grid min-h-[650px] items-center gap-10 px-7 py-10 sm:px-12 lg:min-h-[540px] lg:grid-cols-[1fr_390px] lg:px-16 lg:py-8 xl:px-20">
            <div className="max-w-2xl text-white">
              <p className="caps text-[10px] text-accent-400">Security by design</p>
              <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
                Your business stays<br className="hidden sm:block" /> your business.
              </h2>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75">
                Your operational and financial records stay inside your own private company environment.
              </p>

              <div className="mt-9 inline-flex flex-wrap items-center gap-4 rounded-full bg-black/35 px-5 py-3 text-xs font-semibold backdrop-blur-sm sm:text-sm">
                <span>Private workspace</span>
                <span className="relative h-8 w-16 rounded-full bg-white/15" aria-hidden>
                  <span className="absolute right-1 top-1 h-6 w-6 rounded-full bg-accent-500 shadow-[var(--shadow-cta)]" />
                </span>
                <span>Role-based access</span>
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-6 text-ink-800 shadow-2xl sm:p-8">
              <h3 className="text-center font-display text-2xl font-extrabold leading-tight text-ink-900">
                Protection built into your workspace
              </h3>
              <div className="mt-7 space-y-3">
                {SECURITY.map((s) => (
                  <div key={s.title} className="flex items-center gap-3 rounded-xl bg-sand-50 px-4 py-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                      <s.Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-ink-800">{s.title}</span>
                  </div>
                ))}
              </div>
              <CtaButton href="/register" size="md" full arrow className="mt-6">
                Create your private workspace
              </CtaButton>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 15 · Onboarding ══════════════════════════════════ */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <SectionHead
          title="You don't need a six-month implementation."
          sub="You already have an operation. The point is to start running it here, not to rebuild it first."
        />
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {ONBOARDING.map((s) => (
            <li key={s.n} className="lift rounded-2xl border border-ink-200 bg-white p-7">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-deep-600 font-display text-sm font-extrabold text-white">
                {s.n}
              </span>
              <h3 className="mt-5 font-bold leading-snug text-ink-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.desc}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 text-center">
          <CtaButton href="/register" arrow>Create your company</CtaButton>
        </div>
      </section>

      {/* ══ 17 · Pricing ═════════════════════════════════════ */}
      <section id="pricing" className="bg-ink-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionHead
            title="Start small. Scale when your operation does."
            sub="Every plan runs in your own private workspace on its own subdomain. Move up when your team and volume do."
          />
          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.code}
                className={`lift relative flex flex-col rounded-2xl border p-7 ${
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
                {p.featured ? (
                  <CtaButton href="/register" size="md" full className="mt-8">
                    {`Start with ${p.name}`}
                  </CtaButton>
                ) : (
                  <GhostButton href="/register" size="md" full tone="brand" className="mt-8">
                    {p.code === "enterprise" ? "Talk to us" : `Start with ${p.name}`}
                  </GhostButton>
                )}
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
        <SectionHead title="Questions logistics companies ask." />
        <div className="mt-12 space-y-3">
          {FAQ.map((f) => <FaqItem key={f.q} q={f.q} a={f.a} />)}
        </div>
      </section>

      {/* ══ 19 · Final CTA ═══════════════════════════════════ */}
      <section className="relative isolate overflow-hidden bg-sand-50 px-6 pb-24 pt-28 text-center sm:pb-28 sm:pt-36">
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
          aria-hidden
        >
          <path d="M160 390 C 390 470, 575 390, 680 250 S 920 15, 1265 74" fill="none" stroke="var(--color-sand-200)" strokeWidth="3" />
          <circle cx="160" cy="390" r="14" fill="var(--color-sand-50)" stroke="var(--color-sand-200)" strokeWidth="3" />
          <circle cx="1265" cy="74" r="14" fill="var(--color-sand-50)" stroke="var(--color-sand-200)" strokeWidth="3" />
          <path d="M1040 38 L1070 36 L1087 51 L1070 67 L1040 64 Z" fill="var(--color-sand-50)" stroke="var(--color-sand-200)" strokeWidth="3" strokeLinejoin="round" />
        </svg>

        <div className="relative mx-auto max-w-4xl">
          <h2 className="display-poster text-4xl text-ink-900 sm:text-6xl lg:text-7xl">
            Tomorrow&rsquo;s operation can run differently.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-500 sm:text-lg">
            Give your team one place to see what&rsquo;s moving, what&rsquo;s waiting and what&rsquo;s owed.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <CtaButton href="/register" arrow full className="sm:w-auto">Start free</CtaButton>
            <GhostButton href="/login" full className="sm:w-auto">Sign in</GhostButton>
          </div>
          <p className="mt-5 text-sm text-ink-400">No credit card required</p>
        </div>
      </section>

      </main>

      {/* ══ Footer ═══════════════════════════════════════════ */}
      <div className="bg-sand-50 px-4 sm:px-6">
        <footer id="footer" className="relative mx-auto min-h-[620px] max-w-[1400px] overflow-hidden rounded-t-[2.75rem] bg-ink-950 px-7 pb-72 pt-16 text-white sm:rounded-t-[4.5rem] sm:px-14 sm:pb-80 sm:pt-20 lg:px-20">
          <div className="relative z-20 grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1fr] lg:gap-14">
            <div className="max-w-sm">
              <Logo reverse className="h-8" />
              <p className="mt-5 text-sm leading-relaxed text-ondark/70">
                Everything behind every shipment. One operating system for clearing, forwarding and transport companies.
              </p>
              <p className="mt-10 text-xs text-ondark/50">
                &copy; {new Date().getFullYear()} {PLATFORM_NAME}. All rights reserved.
              </p>
            </div>

            <nav aria-label="Platform" className="text-sm">
              <h3 className="font-display text-lg font-bold text-white">Platform</h3>
              <div className="mt-5 flex flex-col gap-3.5 text-ondark/65">
                <a href="#product" className="hover:text-accent-400">Product</a>
                <a href="#workflow" className="hover:text-accent-400">How it works</a>
                <a href="#pricing" className="hover:text-accent-400">Pricing</a>
                <a href="#faq" className="hover:text-accent-400">FAQ</a>
              </div>
            </nav>

            <nav aria-label="Solutions" className="text-sm">
              <h3 className="font-display text-lg font-bold text-white">Solutions</h3>
              <div className="mt-5 flex flex-col gap-3.5 text-ondark/65">
                <Link href="/clearing-forwarding-software" className="hover:text-accent-400">Clearing software</Link>
                <Link href="/transport-management-system" className="hover:text-accent-400">Transport management</Link>
                <Link href="/fleet-management-software" className="hover:text-accent-400">Fleet management</Link>
                <Link href="/freight-forwarding-software" className="hover:text-accent-400">Freight forwarding</Link>
              </div>
            </nav>

            <div>
              <h3 className="font-display text-lg font-bold text-white">Your workspace</h3>
              <p className="mt-5 text-sm leading-relaxed text-ondark/65">
                Start a private workspace for your logistics operation or return to your team.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <CtaButton href="/register" size="md">Start free</CtaButton>
                <GhostButton href="/login" size="md" tone="onDark">Sign in</GhostButton>
              </div>
            </div>
          </div>

          {/* A monochrome container wall anchors the footer, echoing the
              reference without introducing unsupported newsletter/social UI. */}
          <div className="absolute inset-x-0 bottom-0 z-0 h-72 sm:h-80" aria-hidden>
            <Image
              src="/img/texture-containers.webp"
              alt=""
              fill
              sizes="(min-width: 1400px) 1400px, 100vw"
              className="object-cover object-top grayscale brightness-[0.22] contrast-125"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-ink-950 via-ink-950/35 to-transparent" />
          </div>
        </footer>
      </div>
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-xl border transition-colors duration-300 ${open ? "border-brand-300 bg-brand-50/40" : "border-ink-200 hover:border-brand-300"}`}>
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
