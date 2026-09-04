"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { useWorkspaceReady, useWorkspaceStatus } from "@/lib/workspaceStatus";
import { IconArrowRight, IconCheck, IconGrid, IconSpark } from "@/components/icons";
import { LogoMark } from "@/components/Logo";

const SEEN_KEY = "shehena.getting-started-seen";

type Completion = { clients: boolean; vehicles: boolean; cash: boolean; team: boolean; trips: boolean };

const TOUR = [
  { target: "dashboard", title: "Your daily overview", body: "See what is moving, waiting for attention, and owed across the company." },
  { target: "clients", title: "Clients", body: "Keep customer contacts, contracts, operational work and account activity connected." },
  { target: "clearance", title: "Clearance", body: "Open clearing files and follow each one through its workflow to release." },
  { target: "cash", title: "Cash Management", body: "Request operational cash, route approvals, record payments and control branch deposits from one place." },
  { target: "transport", title: "Fleet and trips", body: "Manage vehicles and drivers, assign trips, and follow delivery progress and costs." },
  { target: "finance", title: "Finance", body: "Work with invoices, salaries, loans, advances and financial approvals." },
  { target: "team", title: "Team and access", body: "Invite colleagues and organize responsibilities with roles and departments." },
] as const;

function hasAny(data: any) {
  if (typeof data?.count === "number") return data.count > 0;
  if (Array.isArray(data?.results)) return data.results.length > 0;
  if (Array.isArray(data)) return data.length > 0;
  return false;
}

export function DashboardGettingStarted({ preview = false }: { preview?: boolean }) {
  const permissions = usePermissions();
  const email = useAuth((state) => state.email);
  const workspaceReady = useWorkspaceReady();
  const needsCompanySetup = useWorkspaceStatus((state) => state.payload?.needs_company_setup ?? false);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const checklistRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!permissions.loaded) return;
    if (preview) {
      setInitialized(true);
      setTourStep((current) => current ?? 0);
      return;
    }
    if (!workspaceReady || !email) return;
    const params = new URLSearchParams(window.location.search);
    const requestedWelcome = params.get("welcome") === "1";
    let seen = false;
    const seenKey = `${SEEN_KEY}:${email.trim().toLowerCase()}`;
    try {
      seen = localStorage.getItem(seenKey) === "1";
      if (requestedWelcome && !seen) localStorage.setItem(seenKey, "1");
    } catch { /* ignore */ }
    if (requestedWelcome && !seen) setTourStep(0);
    if (requestedWelcome) {
      params.delete("welcome");
      const query = params.toString();
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }
    setInitialized(true);
  }, [email, permissions.loaded, preview, workspaceReady]);

  useEffect(() => {
    if (!permissions.isOwnerOrAdmin || !workspaceReady) return;
    Promise.allSettled([
      api.get("/api/v1/clients/", { params: { page_size: 1 } }),
      api.get("/api/v1/vehicles/", { params: { page_size: 1 } }),
      api.get("/api/v1/cash-requests/", { params: { page_size: 1 } }),
      api.get("/api/v1/auth/team/", { params: { page_size: 2 } }),
      api.get("/api/v1/trips/", { params: { page_size: 1 } }),
    ]).then(([clients, vehicles, cash, team, trips]) => {
      setCompletion({
        clients: clients.status === "fulfilled" && hasAny(clients.value.data),
        vehicles: vehicles.status === "fulfilled" && hasAny(vehicles.value.data),
        cash: cash.status === "fulfilled" && hasAny(cash.value.data),
        team: team.status === "fulfilled" && (team.value.data?.count > 1 || team.value.data?.results?.length > 1 || (Array.isArray(team.value.data) && team.value.data.length > 1)),
        trips: trips.status === "fulfilled" && hasAny(trips.value.data),
      });
    });
  }, [permissions.isOwnerOrAdmin, workspaceReady]);

  useEffect(() => {
    if (!expanded) return;
    function closeOnOutsidePress(event: PointerEvent) {
      if (checklistRef.current && !checklistRef.current.contains(event.target as Node)) {
        setExpanded(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  if (!permissions.loaded || !initialized) return null;

  const items = [
    { label: "Complete company details", href: "/settings?tab=workspace", done: !needsCompanySetup },
    { label: "Add your first client", href: "/clients/create", done: completion?.clients ?? false },
    { label: "Add a vehicle", href: "/vehicles?action=create", done: completion?.vehicles ?? false },
    { label: "Create your first cash request", href: "/cash/create", done: completion?.cash ?? false },
    { label: "Invite a team member", href: "/team", done: completion?.team ?? false },
    { label: "Create your first trip", href: "/trips/create", done: completion?.trips ?? false },
  ];
  const tour = permissions.isOwnerOrHOD ? TOUR : TOUR.filter((item) => item.target !== "team");
  const completeCount = items.filter((item) => item.done).length;

  function minimize() {
    setExpanded(false);
  }

  const checklist = (
    <section ref={checklistRef} className="fixed bottom-24 right-5 z-[150] max-h-[calc(100dvh-8rem)] w-[410px] max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-3xl border border-ink-100 bg-white shadow-2xl">
      <div className="brand-gradient px-5 py-5 text-white sm:px-6">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-white/30">
            <LogoMark className="h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-white/70"> Your Shehena guide</div>
            <h2 className="mt-1 text-xl font-bold">Make this workspace yours</h2>
            <p className="mt-1 text-sm text-white/75">I’ll help you through the useful first steps.</p>
          </div>
        </div>
        {permissions.isOwnerOrAdmin && (
          <div className="mt-5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-accent-400 transition-all" style={{ width: `${(completeCount / items.length) * 100}%` }} />
            </div>
            <span className="text-xs font-semibold text-white/75">{completeCount}/{items.length}</span>
          </div>
        )}
      </div>

      {permissions.isOwnerOrAdmin ? (
        <div className="grid grid-cols-1 gap-px bg-ink-100">
          {items.map((item) => (
            <Link key={item.label} href={item.href} onClick={minimize} className="group flex items-start gap-3 bg-white p-4 transition hover:bg-brand-50/50">
              <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${item.done ? "border-success-500 bg-success-500 text-white" : "border-ink-200 text-ink-300 group-hover:border-brand-400"}`}>
                {item.done && <IconCheck className="h-3.5 w-3.5" />}
              </span>
              <span className="text-sm font-semibold leading-5 text-ink-700">{item.label}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="px-6 py-5 text-sm leading-6 text-ink-500">Take a quick tour whenever you want a refresher on where things live.</p>
      )}
      <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3">
        <button type="button" onClick={() => { setTourStep(0); minimize(); }} className="text-xs font-semibold text-brand-600 hover:text-brand-800">Show me around</button>
        <button type="button" onClick={minimize} className="ml-auto text-xs font-semibold text-ink-400 hover:text-ink-700">Minimize</button>
      </div>
    </section>
  );

  return (
    <>
      {expanded && checklist}

      {!expanded && tourStep === null && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="group fixed bottom-5 right-5 z-[140] flex items-center overflow-hidden rounded-full bg-white p-2 shadow-xl ring-1 ring-ink-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl focus-visible:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
          aria-label="Open your Shehena guide"
        >
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full brand-gradient">
            <span className="absolute inset-1 rounded-full border border-dashed border-white/55 motion-safe:animate-spin motion-reduce:animate-none [animation-duration:7s]" aria-hidden>
              <span className="absolute left-1/2 top-[-3px] h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent-400 shadow-[0_0_8px_rgba(255,177,74,0.8)]" />
            </span>
            <span className="relative grid h-9 w-9 place-items-center rounded-full bg-deep-700/80 transition-transform duration-500 group-hover:scale-105 group-focus-visible:scale-105">
              <LogoMark reverse className="h-6" />
            </span>
          </span>
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-left opacity-0 transition-all duration-300 ease-out group-hover:max-w-32 group-hover:pl-2 group-hover:pr-2 group-hover:opacity-100 group-focus-visible:max-w-32 group-focus-visible:pl-2 group-focus-visible:pr-2 group-focus-visible:opacity-100">
            <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-brand-600">Your guide</span>
            <span className="block text-sm font-bold text-ink-800">Need a hand?</span>
          </span>
        </button>
      )}

      {tourStep !== null && <NavigationTour preview={preview} steps={tour} step={tourStep} setStep={setTourStep} />}
    </>
  );
}

function NavigationTour({ preview, steps, step, setStep }: { preview: boolean; steps: readonly (typeof TOUR)[number][]; step: number; setStep: (step: number | null) => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const item = steps[step];

  useEffect(() => {
    const update = () => setRect(document.querySelector(`[data-tour="${item.target}"]`)?.getBoundingClientRect() ?? null);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [item.target]);

  if (typeof document === "undefined") return null;
  const targetVisible = rect && rect.right > 0 && rect.bottom > 0;
  const top = targetVisible ? Math.max(16, Math.min(window.innerHeight - 260, rect.top - 8)) : window.innerHeight / 2 - 120;
  const left = targetVisible ? Math.min(window.innerWidth - 360, rect.right + 18) : Math.max(16, window.innerWidth / 2 - 170);

  return createPortal(
    <div className="fixed inset-0 z-[300]" role="dialog" aria-modal="true" aria-label="Workspace tour" onClick={() => setStep(null)}>
      {targetVisible ? (
        <div className="pointer-events-none fixed rounded-xl ring-4 ring-accent-400" style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8, boxShadow: "0 0 0 9999px rgb(10 31 38 / 0.68)" }} />
      ) : (
        <div className="pointer-events-none fixed inset-0 bg-ink-950/70" />
      )}
      <div className="fixed w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-white p-5 shadow-2xl" style={{ top, left }} onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{preview ? "Preview · " : ""}{step + 1} of {steps.length}</span>
          <button type="button" onClick={() => setStep(null)} className="text-xs font-semibold text-ink-400 hover:text-ink-700">Skip tour</button>
        </div>
        <div className="mt-4 flex gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><IconGrid className="h-5 w-5" /></div>
          <div><h3 className="font-bold text-ink-900">{item.title}</h3><p className="mt-1 text-sm leading-6 text-ink-500">{item.body}</p></div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="text-sm font-semibold text-ink-500 disabled:opacity-30">Back</button>
          <button type="button" onClick={() => step === steps.length - 1 ? setStep(null) : setStep(step + 1)} className="inline-flex items-center gap-2 rounded-xl bg-deep-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-700">
            {step === steps.length - 1 ? "Finish" : "Next"} <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
