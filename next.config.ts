import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep the development compiler isolated from production builds. Writing
  // both into `.next` while `next dev` is running can leave the dev server
  // referencing production-only chunks, which prevents client hydration.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Hide the development indicator during `next dev`.
  devIndicators: false,
  // Playwright uses the loopback IP rather than localhost.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
