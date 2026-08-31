"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth, useAuthHydrated } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import { api } from "@/lib/api";
import { workspaceUrlFromDomain, apexUrl } from "@/lib/tenant";
import { toggleTheme } from "@/lib/theme";
import { PLATFORM_NAME } from "@/lib/brand";
import { Avatar } from "@/components/primitives";
import { RouteProgress } from "@/components/RouteProgress";
import {
  IconGrid, IconUsers, IconTruck, IconFile, IconInvoice, IconFuel,
  IconSearch, IconBell, IconSun, IconMoon, IconChevronDown, IconCheck, IconCard, IconShield, IconCash, IconMail, IconReport, IconBuilding, IconLayers,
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
  /** Optional gate — item is hidden (not disabled) when this returns false.
   * No current top-level item sets one: every module's list-level route
   * today is open to any active tenant member (verified against the live
   * backend permission classes, see Module 1's memory.md 2026-08-11 entry). */
  require?: (p: Perm) => boolean;
  subItems?: SubNavEntry[];
}

const NAV: NavEntry[] = [
  { href: "/dashboard", label: "Dashboard", Icon: IconGrid },
  { label: "Branch Management", Icon: IconBuilding, subItems: [
    { href: "/branches", label: "All Branches" },
    { href: "/branches/transactions", label: "Transactions" },
    { href: "/branches/daily-balances", label: "Daily Balances" },
    { href: "/branches?action=create", label: "Create Branch", require: (p) => p.isOwnerOrHOD },
  ] },
  { label: "Client Management", Icon: IconUsers, subItems: [
    { href: "/clients", label: "All Clients" },
    { href: "/clients/create", label: "Create Client" },
    { href: "/clients/contracts", label: "Contracts & Contacts" },
  ] },
  { label: "Clearance Management", Icon: IconFile, subItems: [
    { href: "/clearance", label: "All Files" },
    { href: "/clearance/create", label: "Create File" },
    { href: "/clearance/control", label: "Workflow Control" },
  ] },
  { label: "Cash Management", Icon: IconCash, subItems: [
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
  { label: "Transportation", Icon: IconTruck, subItems: [
    { href: "/trips", label: "All Trips" },
    { href: "/trips/create", label: "Create Trip" },
    { href: "/vehicles", label: "Vehicles" },
    { href: "/drivers", label: "Drivers" },
    { href: "/vehicles/compliance", label: "Fleet Compliance" },
  ] },
  { label: "Fuel Management", Icon: IconFuel, subItems: [
    { href: "/fuel", label: "Fuel Orders" },
    { href: "/fuel?action=create", label: "Create Order" },
    { href: "/fuel/ledger", label: "Fuel Control Centre" },
  ] },
  { label: "Letters Management", Icon: IconMail, subItems: [
    { href: "/letters", label: "All Letters" },
    { href: "/letters?action=create", label: "Create Letter" },
    { href: "/letters/organizations", label: "Organizations" },
  ] },
  { label: "Finance Management", Icon: IconInvoice, subItems: [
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
  { label: "User Management", Icon: IconUsers, require: (p) => p.isOwnerOrHOD, subItems: [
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

interface Workspace { tenant_id: string; tenant_name: string; domain: string; role: string; code: string; is_current: boolean; }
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

/** Two-letter mark from the company name (e.g. "Kilimanjaro Traders" → "KT"). */
function workspaceInitials(name: string | null) {
  const parts = (name ?? "").trim().split(/\s+/).filter((w) => w && !/^(the|and|&|of)$/i.test(w));
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts[0]) return parts[0].slice(0, 2).toUpperCase();
  return "W";
}

/**
 * Renders one nav section's items, with Thosmamis AppSidebar.tsx's
 * expand/collapse interaction (toggle-button parent, chevron rotation,
 * animated-height submenu, auto-expand on active subroute) adapted to
 * Freightbase's simpler always-full-width sidebar (no collapsed/icon-only
 * responsive mode, so none of Thosmamis's isExpanded/isHovered label-hiding
 * logic is needed).
 */
function NavList({ items, perm, path }: { items: NavEntry[]; perm: Perm; path: string }) {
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
              <button type="button" onClick={() => setOpenLabel(open ? null : n.label)}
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
                      <Link key={s.href} href={s.href}
                        className={`block rounded-lg px-2.5 py-1.5 text-sm transition ${
                          subActive ? "font-semibold text-brand-700" : "text-ink-500 hover:text-ink-800"}`}>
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
        return (
          <Link key={n.href} href={n.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"}`}>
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
  const [query, setQuery] = useState("");
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null);
  const [wsLoading, setWsLoading] = useState(false);
  const [notifs, setNotifs] = useState<Notif[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const hydrated = useAuthHydrated();

  useEffect(() => {
    if (!hydrated) return;
    if (!access) { router.replace("/login"); return; }
    setReady(true);
  }, [hydrated, access, router]);

  useEffect(() => {
    if (!access) return;
    api.get("/api/v1/auth/me/")
      .then((r) => setSession({ displayName: r.data.display_name ?? r.data.email }))
      .catch(() => {});
  }, [access, setSession]);

  useEffect(() => { setSidebarOpen(false); setUserMenuOpen(false); setNotifOpen(false); }, [path]);

  useEffect(() => {
    if (!userMenuOpen && !notifOpen) return;
    function onPointerDown(e: PointerEvent) {
      const t = e.target as Node;
      if (userMenuOpen && userMenuRef.current && !userMenuRef.current.contains(t)) setUserMenuOpen(false);
      if (notifOpen && notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen, notifOpen]);

  useEffect(() => {
    document.title = tenantName ? `${tenantName} · ${PLATFORM_NAME}` : PLATFORM_NAME;
  }, [tenantName]);

  useEffect(() => {
    if (!userMenuOpen || workspaces !== null) return;
    setWsLoading(true);
    api.get("/api/v1/auth/workspaces/")
      .then((r) => setWorkspaces(r.data.workspaces))
      .catch(() => setWorkspaces([]))
      .finally(() => setWsLoading(false));
  }, [userMenuOpen, workspaces]);

  const loadNotifs = () => {
    api.get("/api/v1/notifications/")
      .then((r) => { setNotifs(r.data.results); setUnreadCount(r.data.unread_count); })
      .catch(() => {});
  };

  useEffect(() => {
    if (!ready) return;
    loadNotifs();
    const t = setInterval(loadNotifs, 60000);
    return () => clearInterval(t);
  }, [ready]);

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
    if (n.link) router.push(n.link);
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
      router.replace("/login");
    }
  }

  if (!hydrated || !ready) return <div className="grid h-screen place-items-center text-ink-400">Loading…</div>;

  function quickSearch(e: React.FormEvent) {
    e.preventDefault();
    const hit = Object.entries(ROUTE_KEYWORDS).find(([kw]) => query.toLowerCase().includes(kw));
    if (hit) { router.push(hit[1]); setQuery(""); }
  }

  function switchTo(w: Workspace) {
    if (w.is_current) { setUserMenuOpen(false); return; }
    window.location.href = `${workspaceUrlFromDomain(w.domain)}/handoff?code=${encodeURIComponent(w.code)}`;
  }

  return (
    <div className="flex h-screen bg-ink-50">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 -translate-x-full flex-col border-r border-ink-100 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : ""}`}>
        <Link href="/dashboard" className="flex items-center gap-2.5 px-5 py-5 hover:bg-ink-50/80">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl brand-gradient text-[13px] font-extrabold text-white">
            {workspaceInitials(tenantName)}
          </div>
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-extrabold tracking-tight text-ink-900">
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
              <NavList items={NAV} perm={perm} path={path} />
            </div>
          </div>
          <div>
            <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Organization</div>
            <div className="space-y-1">
              <NavList items={NAV_TEAM} perm={perm} path={path} />
            </div>
          </div>
        </nav>

        <Link
          href="/account"
          className="m-4 mt-auto rounded-2xl border border-ink-100 bg-ink-50/70 p-3 transition hover:border-brand-200 hover:bg-brand-50/50"
        >
          <div className="flex items-center gap-3">
            <Avatar name={displayName || email || "?"} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink-900">{displayName || email || "Account"}</div>
              {email && displayName && displayName !== email && (
                <div className="truncate text-[11px] text-ink-400">{email}</div>
              )}
            </div>
          </div>
        </Link>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center gap-4 border-b border-ink-100 bg-white px-4 py-3.5 sm:px-8">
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
                <div className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-xl">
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
                <span className="hidden text-sm font-semibold text-ink-800 sm:block">{displayName ?? email}</span>
                <IconChevronDown className="hidden h-4 w-4 text-ink-400 sm:block" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-xl">
                  <div className="px-3 py-2 text-xs text-ink-400">
                    Signed in as <span className="font-semibold text-ink-700">{displayName ?? email}</span>
                    {displayName && displayName !== email && (
                      <span className="block truncate text-[11px] font-normal text-ink-400">{email}</span>
                    )}
                  </div>

                  <Link href="/account" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    My account
                  </Link>
                  <Link href="/account/salaries" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    My salaries
                  </Link>
                  <Link href="/account/loans" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    My loans
                  </Link>
                  <Link href="/account/guarantor-loans" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    Guarantor loans
                  </Link>
                  <Link href="/account/advances" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    My advances
                  </Link>
                  <Link href="/finance/people" onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
                    Leave & payroll profile
                  </Link>
                  <div className="my-1 h-px bg-ink-100" />

                  <div className="px-3 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Your workspaces</div>
                  {wsLoading && <div className="px-3 py-2 text-sm text-ink-400">Loading…</div>}
                  {workspaces?.map((w) => (
                    <button key={w.tenant_id} onClick={() => switchTo(w)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                        w.is_current ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-ink-50"}`}>
                      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink-100 text-[10px] font-bold text-ink-600">
                        {w.tenant_name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="flex-1 truncate">
                        <span className="block truncate font-medium">{w.tenant_name}</span>
                        <span className="block text-[11px] capitalize text-ink-400">{w.role}</span>
                      </span>
                      {w.is_current && <IconCheck className="h-4 w-4 shrink-0 text-brand-600" />}
                    </button>
                  ))}
                  {workspaces && workspaces.length === 0 && !wsLoading && (
                    <div className="px-3 py-2 text-sm text-ink-400">No other workspaces.</div>
                  )}

                  <a href={`${apexUrl()}/register`} className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50">
                    + Create new workspace
                  </a>
                  <div className="my-1 h-px bg-ink-100" />
                  <button onClick={signOut}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-error-600 hover:bg-error-50">
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto p-4 sm:p-8">
          {children}
          <RouteProgress />
        </main>
      </div>
    </div>
  );
}
