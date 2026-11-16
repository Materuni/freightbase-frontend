import { NextResponse, type NextRequest } from "next/server";

const PRIVATE_OR_AUTH_ROUTE = /^\/(?:account|billing|bond|branches|cash|clearance|clients|company-setup|dashboard|drivers|finance|fuel|invoices|letters|reports|settings|team|trips|vehicles|login|register|forgot-password|reset-password|invite|handoff)(?:\/|$)/;
const canonicalSite = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://shehena.co.tz");

export function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const isCanonicalHost = hostname === canonicalSite.hostname;
  const isWwwAlias = hostname === `www.${canonicalSite.hostname}`;
  const needsHttps = process.env.NODE_ENV === "production" && isCanonicalHost && forwardedProtocol === "http";

  if (isWwwAlias || needsHttps) {
    const destination = request.nextUrl.clone();
    destination.protocol = canonicalSite.protocol;
    destination.hostname = canonicalSite.hostname;
    destination.port = canonicalSite.port;
    return NextResponse.redirect(destination, 308);
  }

  // The Platform console: console.<domain>/... is served from /console/...
  // and /console/... is not reachable from any other host.
  const path = request.nextUrl.pathname;
  if (hostname.startsWith("console.")) {
    const rewritten = request.nextUrl.clone();
    rewritten.pathname = path.startsWith("/console") ? path : `/console${path === "/" ? "" : path}`;
    const consoleResponse = NextResponse.rewrite(rewritten);
    consoleResponse.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return consoleResponse;
  }
  if (path === "/console" || path.startsWith("/console/")) {
    const home = request.nextUrl.clone();
    home.pathname = "/";
    return NextResponse.redirect(home);
  }

  const response = NextResponse.next();
  if (PRIVATE_OR_AUTH_ROUTE.test(request.nextUrl.pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
