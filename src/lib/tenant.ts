const BASE = process.env.NEXT_PUBLIC_BASE_DOMAIN || "localhost";
const API_PORT = process.env.NEXT_PUBLIC_API_PORT || "8010";
const APP_PORT = process.env.NEXT_PUBLIC_APP_PORT || "3000";

export function host(): string {
  return typeof window !== "undefined" ? window.location.hostname : "";
}

/** The tenant subdomain label, or null on the apex. e.g. acme.localhost -> "acme" */
export function subdomain(): string | null {
  const h = host();
  if (!h || h === BASE || h === `www.${BASE}`) return null;
  if (h.endsWith(`.${BASE}`)) return h.slice(0, -(BASE.length + 1)).split(".")[0];
  return null;
}

/** API base for the current host — same hostname, backend port. */
export function apiBase(): string {
  const h = host() || BASE;
  return `http://${h}:${API_PORT}`;
}

/** Full URL of a tenant's workspace app, given just its subdomain label. */
export function workspaceUrl(sub: string): string {
  return `http://${sub}.${BASE}:${APP_PORT}`;
}

/** Full URL of a tenant's workspace app, given its full domain (as returned
 * by the backend, e.g. "acme.localhost"). */
export function workspaceUrlFromDomain(domain: string): string {
  return `http://${domain}:${APP_PORT}`;
}

/** The apex marketing/sign-up site, linkable from any tenant subdomain. */
export function apexUrl(): string {
  return `http://${BASE}:${APP_PORT}`;
}

export const BASE_DOMAIN = BASE;
