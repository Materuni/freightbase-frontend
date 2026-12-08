"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth, useAuthHydrated } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { api } from "@/lib/api";
import { safeAppPath } from "@/lib/navigation";
import { apiList } from "@/lib/collections";
import { UnsavedChangesGuard } from "@/components/UnsavedChangesGuard";
import { SubscriptionBanner } from "@/components/SubscriptionBanner";
import { apexUrl, workspaceHandoffUrl } from "@/lib/tenant";
import { ingestSchemaStatus, useWorkspaceReady, useWorkspaceStatus, useWorkspaceStatusPoll, clearWaitingForSchema, takePendingHandoff } from "@/lib/workspaceStatus";
import { toggleTheme } from "@/lib/theme";
import { PLATFORM_NAME } from "@/lib/brand";
import { RouteProgress } from "@/components/RouteProgress";
import { LogoMark } from "@/components/Logo";
import {
  IconGrid, IconUsers, IconTruck, IconFile, IconInvoice, IconFuel,
  IconSearch, IconUser, IconLogout, IconBell, IconSun, IconMoon, IconChevronDown, IconCheck, IconCard, IconShield, IconCash, IconMail, IconReport, IconBuilding, IconLayers,
  IconPlus,
} from "@/components/icons";

type Perm = ReturnType<typeof usePermissions.getState>;

interface SubNavEntry {
  href: string;
  label: string;
  /** Optional gate, same contract as NavEntry.require — checked before this
   * subItem renders. Only set where a real backend permission rule already
   * exists for this specific action (e.g. Branches' "Create Branch" mirrors
   * IsOwnerOrHOD) — never invented defensively for a module with no
   * built-out permission rule yet. */
  require?: (p: Perm) => boolean;
}

interface NavEntry {
  /** Absent when subItems are present — matches Thosmamis's AppSidebar.tsx
   * pattern: a parent with subItems is a toggle-only button, never itself a
   * link, so there's no ambiguity between "navigate" and "expand" on one
   * click target. The first subItem carries the module's main destination. */
  href?: string;
  label: string;
  Icon: typeof IconGrid;
  tourId?: "dashboard" | "clients" | "clearance" | "cash" | "transport" | "finance" | "team";
  /** Optional gate — item is hidden (not disabled) when this returns false.
   * No current top-level item sets one: every module's list-level route
   * today is open to any active tenant member (verified against the live
   * backend permission classes, see Module 1's memory.md 2026-08-11 entry). */
  require?: (p: Perm) => boolean;
  subItems?: SubNavEntry[];
}

const NAV: NavEntry[] = [
  { href: "/dashboard", label: "Dashboard", Icon: IconGrid, tourId: "dashboard" },
  { label: "Branch Management", Icon: IconBuilding, subItems: [
    { href: "/branches", label: "All Branches" },
    { href: "/branches/transactions", label: "Transactions" },
    { href: "/branches/daily-balances", label: "Daily Balances" },
    { href: "/branches?action=create", label: "Create Branch", require: (p) => p.isOwnerOrHOD },
  ] },
  { label: "Client Management", Icon: IconUsers, tourId: "clients", subItems: [
    { href: "/clients", label: "All Clients" },
    { href: "/clients/create", label: "Create Client" },
    { href: "/clients/contracts", label: "Contracts & Contacts" },
  ] },
  { label: "Clearance Management", Icon: IconFile, tourId: "clearance", subItems: [
    { href: "/clearance", label: "All Files" },
    { href: "/clearance/create", label: "Create File" },
    { href: "/clearance/billing", label: "Billing" },
    { href: "/clearance/statuses", label: "Manage Statuses" },
  ] },
  { label: "Cash Management", Icon: IconCash, tourId: "cash", subItems: [
    { href: "/cash", label: "All Requests" },
    { href: "/cash/create", label: "Create Request" },
    { href: "/cash/deposits", label: "Container Deposits" },
    { href: "/cash/insights", label: "Insights" },
    { href: "/cash/control", label: "Approvals & Deposits" },
  ] },
  { label: "Bond Management", Icon: IconShield, subItems: [
    { href: "/bond", label: "Bond Files" },
    { href: "/bond?action=create", label: "Create Bond File" },
    { href: "/bond/accounts", label: "Bond Accounts" },
    { href: "/bond/control", label: "Lifecycle & Billing" },
  ] },
  { label: "Transportation", Icon: IconTruck, tourId: "transport", subItems: [
    { href: "/trips", label: "All Trips" },
    { href: "/trips/create", label: "Create Trip" },
    { href: "/trips/billing", label: "Billing" },
    { href: "/vehicles", label: "Vehicles" },
    { href: "/drivers", label: "Drivers" },
    { href: "/vehicles/compliance", label: "Fleet Compliance" },
  ] },
  { label: "Fuel Management", Icon: IconFuel, subItems: [
    { href: "/fuel", label: "Fuel Orders" },
    { href: "/fuel/create", label: "Create Order" },
    { href: "/fuel/ledger", label: "Fuel Control Centre" },
  ] },
  { label: "Letters Management", Icon: IconMail, subItems: [
    { href: "/letters", label: "All Letters" },
    { href: "/letters?action=create", label: "Create Letter" },
    { href: "/letters/organizations", label: "Organizations" },
  ] },
  { label: "Finance Management", Icon: IconInvoice, tourId: "finance", subItems: [
    { href: "/invoices", label: "Invoices" },
    { href: "/finance/salaries", label: "Salaries" },
    { href: "/finance/projected-eom", label: "Projected EOM" },
    { href: "/finance/loans", label: "Loans" },
    { href: "/finance/advances", label: "Advances" },
    { href: "/finance/fines", label: "Staff fines" },
    { href: "/finance/payroll-profiles", label: "Payroll profiles" },
    { href: "/finance/people", label: "Leave & Payment Audit" },
  ] },
  { href: "/reports", label: "Reports", Icon: IconReport },
];
const NAV_TEAM: NavEntry[] = [
  { label: "User Management", Icon: IconUsers, tourId: "team", require: (p) => p.isOwnerOrHOD, subItems: [
    { href: "/team", label: "Users" },
    { href: "/team/departments", label: "Departments" },
    { href: "/team/bulk", label: "Bulk updates" },
  ] },
  { href: "/settings", label: "Workspace settings", Icon: IconLayers },
  { href: "/billing", label: "Billing", Icon: IconCard },
];

const ROUTE_KEYWORDS: Record<string, string> = {
  client: "/clients", clients: "/clients",
  branch: "/branches", branches: "/branches",
  fleet: "/vehicles", vehicle: "/vehicles", vehicles: "/vehicles", truck: "/vehicles",
  driver: "/drivers", drivers: "/drivers",
  trip: "/trips", trips: "/trips", transportation: "/trips",
  clearance: "/clearance", file: "/clearance", files: "/clearance",
  bond: "/bond", chassis: "/bond", "in-bond": "/bond", inbond: "/bond",
  cash: "/cash", deposit: "/cash/deposits", deposits: "/cash/deposits", container: "/cash/deposits",
  letter: "/letters", letters: "/letters", correspondence: "/letters",
  report: "/reports", reports: "/reports", export: "/reports", csv: "/reports",
  invoice: "/invoices", invoices: "/invoices", finance: "/finance/salaries",
  salary: "/finance/salaries", salaries: "/finance/salaries", payroll: "/finance/salaries",
  loan: "/finance/loans", loans: "/finance/loans",
  advance: "/finance/advances", advances: "/finance/advances",
  fine: "/finance/fines", fines: "/finance/fines",
  eom: "/finance/projected-eom", "end of month": "/finance/projected-eom",
  "payroll profile": "/finance/payroll-profiles",
  leave: "/finance/people", settlement: "/finance/people",
  fuel: "/fuel",
  maintenance: "/vehicles/compliance", insurance: "/vehicles/compliance", compliance: "/vehicles/compliance",
  contract: "/clients/contracts", personnel: "/clients/contracts",
  team: "/team", staff: "/team", users: "/team",
  department: "/team/departments", departments: "/team/departments",
  "bulk update": "/team/bulk",
  billing: "/billing", plan: "/billing", subscription: "/billing", upgrade: "/billing",
  settings: "/settings", "cash settings": "/settings",
  category: "/settings", categories: "/settings",
};

const QUICK_ACTIONS_KEY = "shehena.quick-actions.v1";
const DEFAULT_QUICK_ACTIONS = ["client", "clearance", "trip", "cash", "team"];
interface QuickAction {
  id: string;
  href: string;
  label: string;
  description: string;
  Icon: typeof IconGrid;
  require?: (p: Perm) => boolean;
}
const QUICK_ACTION_CATALOG: QuickAction[] = [
  { id: "client", href: "/clients/create", label: "New client", description: "Add a customer record", Icon: IconUsers },
  { id: "clearance", href: "/clearance/create", label: "Clearance file", description: "Start a clearing workflow", Icon: IconFile },
  { id: "trip", href: "/trips/create", label: "New trip", description: "Plan a vehicle movement", Icon: IconTruck },
  { id: "cash", href: "/cash/create", label: "Cash request", description: "Request an operational payment", Icon: IconCash },
  { id: "vehicle", href: "/vehicles?action=create", label: "Add vehicle", description: "Register a fleet vehicle", Icon: IconTruck },
  { id: "fuel", href: "/fuel/create", label: "Fuel order", description: "Create a fuel request", Icon: IconFuel },
  { id: "letter", href: "/letters?action=create", label: "New letter", description: "Prepare company correspondence", Icon: IconMail },
  { id: "bond", href: "/bond?action=create", label: "Bond file", description: "Open an in-bond file", Icon: IconShield },
  { id: "branch", href: "/branches?action=create", label: "Add branch", description: "Create a company branch", Icon: IconBuilding, require: (p: Perm) => p.isOwnerOrHOD },
  { id: "team", href: "/team", label: "Invite teammate", description: "Add someone to the workspace", Icon: IconUsers, require: (p: Perm) => p.isOwnerOrHOD },
];

interface Notif { id: string; title: string; body: string; level: string; link: string; read_at: string | null; created_at: string; }

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** A subItem's href, stripped of its ?query — active-highlighting compares
 * pathname only, so "All X" and "Create X" (same path, different query)
 * tint together while on that module. Deliberate simplification: avoids
 * needing useSearchParams() in a component every authenticated page's
 * layout renders, which would force the whole (app) route group off static
 * rendering for a cosmetic distinction. */
function hrefPath(href: string) {
  return href.split("?")[0];
}

/**
 * Renders one nav section's items, with Thosmamis AppSidebar.tsx's
 * expand/collapse interaction (toggle-button parent, chevron rotation,
 * animated-height submenu, auto-expand on active subroute) adapted to
 * Freightbase's simpler always-full-width sidebar (no collapsed/icon-only
 * responsive mode, so none of Thosmamis's isExpanded/isHovered label-hiding
 * logic is needed).
 */
function NavList({ items, perm, path, navigationReady }: { items: NavEntry[]; perm: Perm; path: string; navigationReady: boolean }) {
  const [openLabel, setOpenLabel] = useState<string | null>(null);

  useEffect(() => {
    const match = items.find((n) =>
      n.subItems?.some((s) => path === hrefPath(s.href) || path.startsWith(`${hrefPath(s.href)}/`))
    );
    setOpenLabel(match ? match.label : null);
  }, [path, items]);

  return (
    <>
      {items.filter((n) => !n.require || n.require(perm)).map((n) => {
        if (n.subItems) {
          const visibleSubItems = n.subItems.filter((s) => !s.require || s.require(perm));
          if (visibleSubItems.length === 0) return null;
          const groupActive = visibleSubItems.some((s) => path === hrefPath(s.href) || path.startsWith(`${hrefPath(s.href)}/`));
          const open = openLabel === n.label;
          return (
            <div key={n.label}>
              <button type="button" onClick={() => setOpenLabel(open ? null : n.label)} data-tour={n.tourId}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  groupActive ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"}`}>
                <n.Icon className={`h-[18px] w-[18px] ${groupActive ? "text-brand-600" : "text-ink-400"}`} />
                <span className="flex-1 text-left">{n.label}</span>
                <IconChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""} ${groupActive ? "text-brand-600" : "text-ink-400"}`} />
              </button>
              <div className="overflow-hidden transition-all duration-200" style={{ maxHeight: open ? visibleSubItems.length * 40 + 8 : 0 }}>
                <div className="ml-[22px] mt-1 space-y-0.5 border-l border-ink-100 pl-4">
                  {visibleSubItems.map((s) => {
                    const thisBase = hrefPath(s.href);
                    const longerSiblingMatch = visibleSubItems.some((other) => {
                      const otherBase = hrefPath(other.href);
                      return other.href !== s.href && path.startsWith(otherBase) && otherBase.length > thisBase.length;
                    });
                    const subActive = !longerSiblingMatch && (path === thisBase || path.startsWith(`${thisBase}/`));
                    return (
                      <Link key={s.href} href={s.href} aria-disabled={!navigationReady}
                        onClick={(event) => { if (!navigationReady) event.preventDefault(); }}
                        className={`block rounded-lg px-2.5 py-1.5 text-sm transition ${
                          !navigationReady ? "cursor-wait text-ink-300" : subActive ? "font-semibold text-brand-700" : "text-ink-500 hover:text-ink-800"}`}>
                        {s.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        }

        if (!n.href) return null;
        const active = path === n.href || path.startsWith(`${n.href}/`);
        const linkReady = navigationReady || n.href === "/dashboard";
        return (
          <Link key={n.href} href={n.href} data-tour={n.tourId} aria-disabled={!linkReady}
            onClick={(event) => { if (!linkReady) event.preventDefault(); }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              !linkReady ? "cursor-wait text-ink-300" : active ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"}`}>
            <n.Icon className={`h-[18px] w-[18px] ${active ? "text-brand-600" : "text-ink-400"}`} />
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { access, refresh, email, displayName, tenantName, logout, setSession } = useAuth();
  const perm = usePermissions();
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [quickActionsEditing, setQuickActionsEditing] = useState(false);
  const [quickActionIds, setQuickActionIds] = useState<string[]>(DEFAULT_QUICK_ACTIONS);
  const [query, setQuery] = useState("");
  const [notifs, setNotifs] = useState<Notif[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickActionsRef = useRef<HTMLDivElement>(null);

  const hydrated = useAuthHydrated();
  const workspaceReady = useWorkspaceReady();
  const schemaStatus = useWorkspaceStatus((s) => s.schemaStatus);
  useWorkspaceStatusPoll();

  useEffect(() => {
    if (!hydrated) return;
    if (!access) { router.replace("/login"); return; }
    setReady(true);
  }, [hydrated, access, router]);

  // Signed out but the browser shows the page again: Back restores it from
  // the back/forward cache without running any code, and another tab may
  // have signed out. Re-read the stored session then, and leave if it's gone.
  useEffect(() => {
    async function recheck() {
      await useAuth.persist?.rehydrate?.();
      if (!useAuth.getState().access) {
        setReady(false);
        window.location.replace(`${apexUrl()}/login`);
      }
    }
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) void recheck(); };
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === "freightbase-auth") void recheck(); };
    const onVisible = () => { if (document.visibilityState === "visible") void recheck(); };
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(QUICK_ACTIONS_KEY) || "null");
      if (Array.isArray(saved) && saved.length > 0) setQuickActionIds(saved.filter((id): id is string => typeof id === "string").slice(0, 5));
    } catch { /* use defaults */ }
  }, []);

  useEffect(() => {
    if (schemaStatus !== "ready") return;
    const pending = takePendingHandoff();
    if (!pending) return;
    window.location.href = workspaceHandoffUrl(pending.subdomain, pending.code, pending.next, { setup: true });
  }, [schemaStatus]);

  useEffect(() => {
    if (!access) return;
    api.get("/api/v1/auth/me/")
      .then((r) => {
        setSession({ displayName: r.data.display_name ?? r.data.email });
        ingestSchemaStatus(r.data.schema_status);
      })
      .catch(() => {});
  }, [access, setSession]);

  useEffect(() => { setSidebarOpen(false); setUserMenuOpen(false); setNotifOpen(false); setQuickActionsOpen(false); setQuickActionsEditing(false); }, [path]);

  useEffect(() => {
    if (!userMenuOpen && !notifOpen && !quickActionsOpen) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node;
      if (userMenuOpen && userMenuRef.current && !userMenuRef.current.contains(t)) setUserMenuOpen(false);
      if (notifOpen && notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false);
      if (quickActionsOpen && quickActionsRef.current && !quickActionsRef.current.contains(t)) {
        setQuickActionsOpen(false);
        setQuickActionsEditing(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setNotifOpen(false);
        setQuickActionsOpen(false);
        setQuickActionsEditing(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen, notifOpen, quickActionsOpen]);

  useEffect(() => {
    document.title = tenantName ? `${tenantName} · ${PLATFORM_NAME}` : PLATFORM_NAME;
  }, [tenantName]);

  const loadNotifs = () => {
    api.get("/api/v1/notifications/")
      .then((r) => { setNotifs(apiList<Notif>(r.data)); setUnreadCount(Number(r.data?.unread_count || 0)); })
      .catch(() => {});
  };

  useEffect(() => {
    if (!ready || !workspaceReady) return;
    loadNotifs();
    const t = setInterval(loadNotifs, 60000);
    return () => clearInterval(t);
  }, [ready, workspaceReady]);

  useEffect(() => {
    if (!ready) return;
    // Session-restore (persisted permission state may be stale) and the
    // mid-session role/archetype-change case (design.md §5) both land here.
    usePermissions.getState().refresh();
  }, [ready]);

  async function openNotif(n: Notif) {
    if (!n.read_at) {
      await api.post(`/api/v1/notifications/${n.id}/read/`).catch(() => {});
      loadNotifs();
    }
    setNotifOpen(false);
    const destination = safeAppPath(n.link);
    if (destination) router.push(destination);
  }

  async function markAllRead() {
    await api.post("/api/v1/notifications/read-all/").catch(() => {});
    loadNotifs();
  }

  async function signOut() {
    try { await api.post("/api/v1/auth/logout/", { refresh }); }
    finally {
      logout();
      usePermissions.getState().clear();
      useWorkspaceStatus.getState().clear();
      clearWaitingForSchema();
      // replace(): the dashboard leaves the history, so Back can't return to it.
      window.location.replace(`${apexUrl()}/login?signed_out=1`);
    }
  }

  if (!hydrated || !ready) return <div className="grid h-screen place-items-center text-ink-400">Loading…</div>;

  function quickSearch(e: React.FormEvent) {
    e.preventDefault();
    const hit = Object.entries(ROUTE_KEYWORDS).find(([kw]) => query.toLowerCase().includes(kw));
    if (hit) { router.push(hit[1]); setQuery(""); }
  }

  const availableQuickActions = QUICK_ACTION_CATALOG.filter((action) => !action.require || action.require(perm));
  const availableQuickActionIds = quickActionIds.filter((id) => availableQuickActions.some((action) => action.id === id));
  const quickActionsAtLimit = availableQuickActionIds.length >= 5;
  const quickActions = quickActionIds
    .map((id) => availableQuickActions.find((action) => action.id === id))
    .filter((action): action is (typeof availableQuickActions)[number] => Boolean(action));

  function saveQuickActionIds(ids: string[]) {
    setQuickActionIds(ids);
    try { localStorage.setItem(QUICK_ACTIONS_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
  }

  function toggleQuickAction(id: string) {
    if (quickActionIds.includes(id)) {
      if (availableQuickActionIds.length > 1) saveQuickActionIds(availableQuickActionIds.filter((value) => value !== id));
      return;
    }
    if (availableQuickActionIds.length < 5) saveQuickActionIds([...availableQuickActionIds, id]);
  }

  return (
    <div className="app-ui flex h-screen bg-ink-50">
      <UnsavedChangesGuard />
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 -translate-x-full flex-col border-r border-ink-100 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : ""}`}>
        <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-5 hover:bg-ink-50/80">
          <div className="grid h-9 w-9 shrink-0 place-items-center">
            <LogoMark className="h-8" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-ink-900">
              {tenantName ?? "Workspace"}
            </div>
            <div className="text-[11px] font-medium text-ink-400">
              Shehe<span className="text-brand-500">na</span>
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 pb-4">
          <div>
            <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Menu</div>
            <div className="space-y-1">
              <NavList items={NAV} perm={perm} path={path} navigationReady={workspaceReady} />
            </div>
          </div>
          <div>
            <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Organization</div>
            <div className="space-y-1">
              <NavList items={NAV_TEAM} perm={perm} path={path} navigationReady={workspaceReady} />
            </div>
          </div>
        </nav>

        {/* Who is signed in, as at the foot of Thosmamis' sidebar. */}
        <div className="border-t border-ink-100 px-4 py-3">
          <div className="flex items-center gap-2.5 px-1" title={displayName ?? email ?? undefined}>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {displayName?.[0]?.toUpperCase() ?? email?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink-800">{displayName ?? email ?? "Account"}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="relative z-[100] flex items-center gap-4 border-b border-ink-100 bg-white px-4 py-3.5 sm:px-8">
          <button onClick={() => setSidebarOpen(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-500 hover:bg-ink-50 lg:hidden" aria-label="Open menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>

          <form onSubmit={quickSearch} className="relative hidden max-w-xs flex-1 sm:block">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to clients, trips, invoices…"
              className="w-full rounded-lg border border-ink-200 bg-ink-50 py-2 pl-9 pr-3 text-sm text-ink-700 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-500/10" />
          </form>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative" ref={quickActionsRef}>
              <button
                type="button"
                onClick={() => {
                  setQuickActionsOpen((open) => !open);
                  setNotifOpen(false);
                  setUserMenuOpen(false);
                }}
                disabled={!workspaceReady}
                title={workspaceReady ? "Open quick actions" : "Quick actions will be ready when workspace setup finishes"}
                className={`group inline-flex h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-wait disabled:opacity-50 ${
                  quickActionsOpen
                    ? "bg-deep-700 text-white shadow-md"
                    : "brand-gradient text-white shadow-sm hover:-translate-y-0.5 hover:shadow-md"
                }`}
                aria-expanded={quickActionsOpen}
                aria-haspopup="menu"
              >
                <span className="grid h-5 w-5 place-items-center rounded-md bg-white/15">
                  <IconPlus className={`h-3.5 w-3.5 transition-transform duration-200 ${quickActionsOpen ? "rotate-45" : "group-hover:rotate-90"}`} />
                </span>
                <span className="hidden sm:inline">Quick actions</span>
                <IconChevronDown className={`hidden h-3.5 w-3.5 transition-transform sm:block ${quickActionsOpen ? "rotate-180" : ""}`} />
              </button>

              {quickActionsOpen && (
                <div className="absolute right-0 z-[120] mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-lift" role="menu">
                  <div className="flex items-start justify-between gap-4 border-b border-ink-100 bg-ink-50/80 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{quickActionsEditing ? "Choose your shortcuts" : "Quick actions"}</p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {quickActionsEditing
                          ? quickActionsAtLimit
                            ? "5 of 5 selected · Remove one to add another"
                            : `${availableQuickActionIds.length} of 5 selected · Choose ${5 - availableQuickActionIds.length} more`
                          : "Jump straight into your most common work."}
                      </p>
                    </div>
                    <button type="button" onClick={() => setQuickActionsEditing((editing) => !editing)} className="text-xs font-bold text-brand-600 hover:text-brand-800">
                      {quickActionsEditing ? "Done" : "Customize"}
                    </button>
                  </div>
                  <div className="grid max-h-[min(65vh,520px)] gap-1 overflow-y-auto p-2">
                    {(quickActionsEditing ? availableQuickActions : quickActions).map((action, index) => {
                      const selected = quickActionIds.includes(action.id);
                      if (quickActionsEditing) return (
                        <button
                          key={action.id}
                          type="button"
                          onClick={() => toggleQuickAction(action.id)}
                          disabled={!selected && quickActionsAtLimit}
                          title={!selected && quickActionsAtLimit ? "Remove one selected action before adding this one" : selected ? "Remove from quick actions" : "Add to quick actions"}
                          className="flex items-center gap-3 rounded-xl p-3 text-left transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:bg-ink-50/60 disabled:opacity-60"
                        >
                          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-400"}`}>
                            <action.Icon className="h-4.5 w-4.5" />
                          </span>
                          <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-ink-800">{action.label}</span><span className="block text-xs text-ink-400">{action.description}</span></span>
                          {selected ? (
                            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-600">
                              Remove <span className="grid h-5 w-5 place-items-center rounded-full border border-brand-500 bg-brand-500 text-white"><IconCheck className="h-3 w-3" /></span>
                            </span>
                          ) : quickActionsAtLimit ? (
                            <span className="max-w-16 text-right text-[10px] font-semibold leading-4 text-ink-400">Remove one first</span>
                          ) : (
                            <span className="grid h-5 w-5 place-items-center rounded-full border border-ink-200 text-ink-400"><IconPlus className="h-3 w-3" /></span>
                          )}
                        </button>
                      );
                      return (
                      <Link
                        key={action.href}
                        href={action.href}
                        role="menuitem"
                        onClick={() => setQuickActionsOpen(false)}
                        className="group/action flex items-center gap-3 rounded-xl p-3 transition hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${index === 0 ? "bg-brand-100 text-brand-700" : index === 1 ? "bg-sky-50 text-sky-700" : index === 2 ? "bg-accent-50 text-accent-700" : index === 3 ? "bg-emerald-50 text-emerald-700" : "bg-violet-50 text-violet-700"}`}>
                          <action.Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-ink-800">{action.label}</span>
                          <span className="mt-0.5 block text-xs text-ink-400">{action.description}</span>
                        </span>
                        <IconPlus className="h-4 w-4 text-ink-300 transition group-hover/action:rotate-90 group-hover/action:text-brand-600" />
                      </Link>
                      );
                    })}
                  </div>
                  {quickActionsEditing && (
                    <div className="flex items-center justify-between gap-3 border-t border-ink-100 px-4 py-2.5">
                      <span className={`text-[11px] font-medium ${quickActionsAtLimit ? "text-accent-700" : "text-ink-400"}`}>
                        {quickActionsAtLimit ? "At the limit—remove a selected item first." : "You can keep up to 5 shortcuts."}
                      </span>
                      <button type="button" onClick={() => saveQuickActionIds(DEFAULT_QUICK_ACTIONS.filter((id) => availableQuickActions.some((action) => action.id === id)))} className="text-xs font-semibold text-ink-400 hover:text-ink-700">Reset defaults</button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="grid h-10 w-10 place-items-center rounded-full text-ink-500 hover:bg-ink-50"
              aria-label="Toggle color theme"
              title="Toggle color theme"
            >
              <IconMoon className="h-5 w-5 dark:hidden" />
              <IconSun className="hidden h-5 w-5 dark:block" />
            </button>
            <div className="relative" ref={notifRef}>
              <button onClick={() => { setNotifOpen((v) => !v); setUserMenuOpen(false); if (!notifOpen) loadNotifs(); }}
                className="grid h-10 w-10 place-items-center rounded-full text-ink-500 hover:bg-ink-50">
                <span className="relative">
                  <IconBell className="h-5 w-5" />
                  {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent-500" />}
                </span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 z-[110] mt-2 w-80 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-lift">
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-400">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs font-medium text-brand-600 hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifs === null && <div className="px-3 py-4 text-center text-sm text-ink-400">Loading…</div>}
                    {notifs?.length === 0 && (
                      <div className="px-3 py-4 text-center text-sm text-ink-400">You're all caught up — no notifications.</div>
                    )}
                    {notifs?.map((n) => (
                      <button key={n.id} onClick={() => openNotif(n)}
                        className={`block w-full rounded-xl px-3 py-2.5 text-left transition hover:bg-ink-50 ${!n.read_at ? "bg-brand-50/50" : ""}`}>
                        <span className="flex items-start gap-2">
                          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${!n.read_at ? "bg-brand-500" : "bg-transparent"}`} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink-800">{n.title}</span>
                            {n.body && <span className="mt-0.5 block truncate text-xs text-ink-500">{n.body}</span>}
                            <span className="mt-1 block text-[11px] text-ink-400">{timeAgo(n.created_at)}</span>
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={userMenuRef}>
              <button onClick={() => { setUserMenuOpen((v) => !v); setNotifOpen(false); }}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-ink-50">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {displayName?.[0]?.toUpperCase() ?? email?.[0]?.toUpperCase()}
                </div>
                <span className="hidden min-w-0 text-left sm:block">
                  <span className="block max-w-44 truncate text-sm font-semibold leading-4 text-ink-800">{displayName ?? "Account"}</span>
                </span>
                <IconChevronDown className="hidden h-4 w-4 text-ink-400 sm:block" />
              </button>
              {userMenuOpen && (
                /* Only what belongs to the person: their account (salaries, loans and
                   advances live there) and signing out. The workspace is shown, not
                   offered -- no switching or creating from here. */
                <div className="absolute right-0 z-[110] mt-2 w-72 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-lift">
                  {/* Who is signed in: name, email and role. */}
                  <div className="flex items-center gap-2.5 px-3 py-2.5">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                      {displayName?.[0]?.toUpperCase() ?? email?.[0]?.toUpperCase()}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-800">{displayName ?? "Account"}</span>
                      {email && <span className="block truncate text-xs text-ink-500">{email}</span>}
                    </span>
                    {perm.role ? <span className="shrink-0 rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-ink-600">{perm.role}</span> : null}
                  </div>
                  <div className="my-1 h-px bg-ink-100" />
                  <Link href="/account" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    <IconUser className="h-4 w-4 text-ink-400" />
                    Profile
                  </Link>
                  <div className="my-1 h-px bg-ink-100" />
                  <button onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-error-600 hover:bg-error-50">
                    <IconLogout className="h-4 w-4" />
                    Sign out
                  </button>
                  <div className="my-1 h-px bg-ink-100" />
                  {/* The workspace, shown not offered: no switching or creating here. */}
                  <div className="flex items-center gap-2.5 px-3 py-2">
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-[10px] font-bold text-brand-700">
                      {(tenantName ?? "W").slice(0, 2).toUpperCase()}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-ink-400">Workspace</span>
                      <span className="block truncate text-sm font-medium text-ink-800">{tenantName ?? "—"}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main data-page-content className="relative flex-1 overflow-y-auto p-4 sm:p-8">
          <SubscriptionBanner />
          {children}
          <RouteProgress />
        </main>
      </div>
    </div>
  );
}
