"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { useWorkspaceStatus } from "@/lib/workspaceStatus";
import { Button } from "@/components/primitives";
import { IconArrowRight, IconCheck, IconGrid, IconSpark } from "@/components/icons";

const DISMISSED_KEY = "shehena.getting-started-dismissed";

type Completion = { clients: boolean; vehicles: boolean; team: boolean; trips: boolean };

const TOUR = [
  { target: "dashboard", title: "Your daily overview", body: "See what is moving, waiting for attention, and owed across the company." },
  { target: "clients", title: "Clients", body: "Keep customer contacts, contracts, operational work and account activity connected." },
  { target: "clearance", title: "Clearance", body: "Open clearing files and follow each one through its workflow to release." },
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

export function DashboardGettingStarted() {
  const canGuide = usePermissions((state) => state.isOwnerOrAdmin);
  const needsCompanySetup = useWorkspaceStatus((state) => state.payload?.needs_company_setup ?? false);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);

  useEffect(() => {
    try { setDismissed(localStorage.getItem(DISMISSED_KEY) === "1"); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!canGuide) return;
    Promise.allSettled([
      api.get("/api/v1/clients/", { params: { page_size: 1 } }),
      api.get("/api/v1/vehicles/", { params: { page_size: 1 } }),
      api.get("/api/v1/auth/team/", { params: { page_size: 2 } }),
      api.get("/api/v1/trips/", { params: { page_size: 1 } }),
    ]).then(([clients, vehicles, team, trips]) => {
      setCompletion({
        clients: clients.status === "fulfilled" && hasAny(clients.value.data),
        vehicles: vehicles.status === "fulfilled" && hasAny(vehicles.value.data),
        team: team.status === "fulfilled" && (team.value.data?.count > 1 || team.value.data?.results?.length > 1 || (Array.isArray(team.value.data) && team.value.data.length > 1)),
        trips: trips.status === "fulfilled" && hasAny(trips.value.data),
      });
    });
  }, [canGuide]);

  if (!canGuide || dismissed) return null;

  const items = [
    { label: "Complete company details", href: "/company-setup", done: !needsCompanySetup },
    { label: "Add your first client", href: "/clients/create", done: completion?.clients ?? false },
    { label: "Add a vehicle", href: "/vehicles?action=create", done: completion?.vehicles ?? false },
    { label: "Invite a team member", href: "/team", done: completion?.team ?? false },
    { label: "Create your first trip", href: "/trips/create", done: completion?.trips ?? false },
  ];
  const completeCount = items.filter((item) => item.done).length;

  function dismiss() {
    try { localStorage.setItem(DISMISSED_KEY, "1"); } catch { /* ignore */ }
    setDismissed(true);
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-sm">
        <div className="brand-gradient px-5 py-5 text-white sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-white/70"><IconSpark className="h-3.5 w-3.5" /> Getting started</div>
              <h2 className="mt-2 text-xl font-bold">Make this workspace yours</h2>
              <p className="mt-1 text-sm text-white/75">A few useful first steps will make daily work easier for your team.</p>
            </div>
            <Button type="button" variant="cta" onClick={() => setTourStep(0)}>Show me around</Button>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-accent-400 transition-all" style={{ width: `${(completeCount / items.length) * 100}%` }} />
            </div>
            <span className="text-xs font-semibold text-white/75">{completeCount}/{items.length}</span>
          </div>
        </div>

        <div className="grid gap-px bg-ink-100 sm:grid-cols-2 xl:grid-cols-5">
          {items.map((item) => (
            <Link key={item.label} href={item.href} className="group flex min-h-24 items-start gap-3 bg-white p-4 transition hover:bg-brand-50/50">
              <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${item.done ? "border-success-500 bg-success-500 text-white" : "border-ink-200 text-ink-300 group-hover:border-brand-400"}`}>
                {item.done && <IconCheck className="h-3.5 w-3.5" />}
              </span>
              <span className="text-sm font-semibold leading-5 text-ink-700">{item.label}</span>
            </Link>
          ))}
        </div>
        <div className="flex justify-end border-t border-ink-100 px-5 py-3">
          <button type="button" onClick={dismiss} className="text-xs font-semibold text-ink-400 hover:text-ink-700">Hide checklist</button>
        </div>
      </section>

      {tourStep !== null && <NavigationTour step={tourStep} setStep={setTourStep} />}
    </>
  );
}

function NavigationTour({ step, setStep }: { step: number; setStep: (step: number | null) => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const item = TOUR[step];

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
    <div className="fixed inset-0 z-[300]" role="dialog" aria-modal="true" aria-label="Workspace tour">
      {targetVisible ? (
        <div className="pointer-events-none fixed rounded-xl ring-4 ring-accent-400" style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8, boxShadow: "0 0 0 9999px rgb(10 31 38 / 0.68)" }} />
      ) : (
        <div className="pointer-events-none fixed inset-0 bg-ink-950/70" />
      )}
      <div className="fixed w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-white p-5 shadow-2xl" style={{ top, left }}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{step + 1} of {TOUR.length}</span>
          <button type="button" onClick={() => setStep(null)} className="text-xs font-semibold text-ink-400 hover:text-ink-700">Skip tour</button>
        </div>
        <div className="mt-4 flex gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><IconGrid className="h-5 w-5" /></div>
          <div><h3 className="font-bold text-ink-900">{item.title}</h3><p className="mt-1 text-sm leading-6 text-ink-500">{item.body}</p></div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="text-sm font-semibold text-ink-500 disabled:opacity-30">Back</button>
          <button type="button" onClick={() => step === TOUR.length - 1 ? setStep(null) : setStep(step + 1)} className="inline-flex items-center gap-2 rounded-xl bg-deep-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-deep-700">
            {step === TOUR.length - 1 ? "Finish" : "Next"} <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
