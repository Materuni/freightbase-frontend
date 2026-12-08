"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { consoleApi, useConsole, ROLE_TONE } from "@/lib/console";
import { IconBuilding, IconCash, IconGrid, IconLayers, IconReport, IconUser, IconUsers } from "@/components/icons";

/** Paths as the browser shows them on console.<domain> (no /console prefix). */
const visible = (p: string) => (p.startsWith("/console") ? p.slice("/console".length) || "/" : p);

const NAV = [
  { href: "/", label: "Overview", Icon: IconGrid, capability: null },
  { href: "/workspaces", label: "Workspaces", Icon: IconBuilding, capability: "view_workspaces" },
  { href: "/payments", label: "Payments", Icon: IconCash, capability: "view_payments" },
  { href: "/users", label: "People", Icon: IconUser, capability: "view_users" },
  { href: "/plans", label: "Plans & prices", Icon: IconLayers, capability: "manage_plans" },
  { href: "/team", label: "Console team", Icon: IconUsers, capability: "manage_team" },
  { href: "/activity", label: "Activity log", Icon: IconReport, capability: "view_activity" },
];

/** Pages open without a console session. */
const PUBLIC = ["/login", "/accept-invite"];

export function ConsoleShell({ children }: { children: ReactNode }) {
  const path = visible(usePathname() || "/");
  const router = useRouter();
  const { access, user, clear, set } = useConsole();
  const [hydrated, setHydrated] = useState(false);
  const onLogin = PUBLIC.includes(path);

  useEffect(() => {
    const p = useConsole.persist;
    if (p.hasHydrated()) setHydrated(true);
    return p.onFinishHydration(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated || onLogin) return;
    if (!access) { router.replace("/login"); return; }
    // The role may have changed since sign-in: read it fresh.
    consoleApi.get("/me/").then((r) => set({ user: r.data })).catch(() => {});
  }, [hydrated, access, onLogin, router, set]);

  // Back after signing out: the page comes back from the browser's memory.
  useEffect(() => {
    const onShow = async (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      await useConsole.persist.rehydrate();
      if (!useConsole.getState().access) window.location.replace("/login");
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  if (onLogin) return <div className="app-ui min-h-screen bg-ink-50">{children}</div>;
  if (!hydrated || !access || !user) {
    return <div className="app-ui grid h-screen place-items-center text-sm text-ink-400">Loading…</div>;
  }

  function signOut() {
    clear();
    window.location.replace("/login");
  }

  return (
    <div className="app-ui flex h-screen bg-ink-50">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-ink-200 bg-white md:flex">
        <div className="flex items-center gap-2.5 border-b border-ink-100 px-5 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-xl brand-gradient text-sm font-bold text-white">S</span>
          <div>
            <p className="text-sm font-bold text-ink-900">Shehena</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Platform console</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.filter((n) => !n.capability || user.capabilities.includes(n.capability)).map((n) => {
            const active = n.href === "/" ? path === "/" : path === n.href || path.startsWith(`${n.href}/`);
            return (
              <Link key={n.href} href={n.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-800"}`}>
                <n.Icon className={`h-[18px] w-[18px] ${active ? "text-brand-600" : "text-ink-400"}`} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-ink-100 p-4 text-xs text-ink-400">
          Every action here is recorded in the activity log.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-ink-200 bg-white px-5 py-3 md:px-8">
          <nav className="flex gap-1 md:hidden">
            {NAV.filter((n) => !n.capability || user.capabilities.includes(n.capability)).map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50">{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-ink-900">{user.name}</p>
              <p className="text-xs text-ink-500">{user.email}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_TONE[user.role] ?? "bg-ink-100 text-ink-700"}`}>{user.role_label}</span>
            <button type="button" onClick={signOut} className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900">
              Sign out
            </button>
          </div>
        </header>
        <main className="relative flex-1 overflow-y-auto p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
