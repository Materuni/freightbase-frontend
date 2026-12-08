// Tenant-aware URL building, driven entirely by NEXT_PUBLIC_* env.
//
// Dev (docker-compose):   BASE_DOMAIN=localhost, API_PORT=8010, APP_PORT=3005
//   → http://<sub>.localhost:3005 (UI)  /  http://<sub>.localhost:8010 (API)
// Prod (image build args): BASE_DOMAIN=shehena.co.tz,
//                          API_BASE_DOMAIN=api.shehena.co.tz, no ports
//   → https://<sub>.shehena.co.tz  /  https://<sub>.api.shehena.co.tz
//
// The presence of a port var is what marks local dev (http); without ports we
// assume TLS-terminating Traefik in front and emit https with no port.
const BASE = process.env.NEXT_PUBLIC_BASE_DOMAIN || "localhost";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_DOMAIN || BASE;
const API_PORT = process.env.NEXT_PUBLIC_API_PORT || "";
const APP_PORT = process.env.NEXT_PUBLIC_APP_PORT || "";
const API_SCHEME = process.env.NEXT_PUBLIC_API_SCHEME || (API_PORT ? "http" : "https");
const APP_SCHEME = process.env.NEXT_PUBLIC_APP_SCHEME || (APP_PORT ? "http" : "https");
const APP_SUFFIX = APP_PORT ? `:${APP_PORT}` : "";
const API_SUFFIX = API_PORT ? `:${API_PORT}` : "";

export function host(): string {
  return typeof window !== "undefined" ? window.location.hostname : "";
}

/** The Platform console's own subdomain: console.<domain>. Not a workspace. */
export const CONSOLE_LABEL = "console";

/** True on console.<domain> (console.localhost in dev). */
export function isConsoleHost(): boolean {
  const h = host();
  return h === `${CONSOLE_LABEL}.${BASE}`;
}

/** The tenant subdomain label, or null on the apex. e.g. acme.localhost -> "acme"
 * The console host is not a workspace: it counts as the apex, so its API
 * calls go to the platform API (api.<domain>), where the console lives. */
export function subdomain(): string | null {
  const h = host();
  if (!h || h === BASE || h === `www.${BASE}`) return null;
  if (h.endsWith(`.${BASE}`)) {
    const label = h.slice(0, -(BASE.length + 1)).split(".")[0];
    return label === CONSOLE_LABEL ? null : label;
  }
  return null;
}

/** The Platform console's address, e.g. https://console.shehena.co.tz */
export function consoleUrl(): string {
  return `${APP_SCHEME}://${CONSOLE_LABEL}.${BASE}${APP_SUFFIX}`;
}

/** API base for the current host — the matching subdomain on the API domain. */
export function apiBase(): string {
  const sub = subdomain();
  return `${API_SCHEME}://${sub ? `${sub}.` : ""}${API_BASE}${API_SUFFIX}`;
}

/** Full URL of a tenant's workspace app, given just its subdomain label. */
export function workspaceUrl(sub: string): string {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(sub) || ["api", "www"].includes(sub)) {
    throw new Error("Invalid workspace subdomain");
  }
  return `${APP_SCHEME}://${sub}.${BASE}${APP_SUFFIX}`;
}

/** Cross-origin handoff URL — minted after apex login or a subdomain rename. */
export function workspaceHandoffUrl(
  sub: string,
  code: string,
  next = "/dashboard",
  extra?: { setup?: boolean },
): string {
  const params = new URLSearchParams({ code, next });
  if (extra?.setup) params.set("setup", "1");
  return `${workspaceUrl(sub)}/handoff?${params.toString()}`;
}

/** Extract a safe tenant label from either a plain subdomain or a full app/API
 * host returned by the backend. Reserved infrastructure hosts must never be
 * treated as workspaces (for example, `api.shehena.co.tz`). */
export function workspaceSubdomainFromDomain(value?: string | null): string | null {
  if (!value) return null;
  const raw = value.trim().toLowerCase();
  if (!raw) return null;

  let hostname = raw;
  try {
    hostname = new URL(raw.includes("://") ? raw : `https://${raw}`).hostname.toLowerCase();
  } catch {
    return null;
  }

  const reservedHosts = new Set([BASE, `www.${BASE}`, API_BASE, `www.${API_BASE}`]);
  if (reservedHosts.has(hostname)) return null;

  let candidate = hostname;
  if (hostname.endsWith(`.${API_BASE}`)) {
    candidate = hostname.slice(0, -(API_BASE.length + 1)).split(".")[0];
  } else if (hostname.endsWith(`.${BASE}`)) {
    candidate = hostname.slice(0, -(BASE.length + 1)).split(".")[0];
  } else if (BASE === "localhost" && hostname.includes(".")) {
    // Local dev against a remote DB (start_dev_with_remote_db.sh): the
    // backend returns deployed domains such as "acme.api.shehena.co.tz".
    // Keep the first label so the workspace opens at acme.localhost, which
    // the backend's dev-only LocalhostAliasTenantMiddleware maps back.
    // Never reached in production, where BASE is the real domain.
    candidate = hostname.split(".")[0];
  }

  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(candidate)) return null;
  if (["api", "www"].includes(candidate)) return null;
  return candidate;
}

/** Full URL of a tenant's workspace app, given the domain the backend stores.
 * The backend's Domain rows are API hosts (e.g. "acme.api.shehena.co.tz",
 * or "acme.localhost" in dev) — only the first label carries the tenant. */
export function workspaceUrlFromDomain(domain: string): string {
  const sub = workspaceSubdomainFromDomain(domain);
  if (!sub) throw new Error("Invalid workspace domain");
  return workspaceUrl(sub);
}

/** The apex marketing/sign-up site, linkable from any tenant subdomain. */
export function apexUrl(): string {
  return `${APP_SCHEME}://${BASE}${APP_SUFFIX}`;
}

export const BASE_DOMAIN = BASE;
