import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep the development compiler isolated from production builds. Writing
  // both into `.next` while `next dev` is running can leave the dev server
  // referencing production-only chunks, which prevents client hydration.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Hide the Next.js "Static Route" badge in the bottom-left during `next dev`.
  devIndicators: {
    appIsrStatus: false,
  },
};

export default nextConfig;
