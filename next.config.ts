import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }],
  },
  // Hide the Next.js "Static Route" badge in the bottom-left during `next dev`.
  devIndicators: {
    appIsrStatus: false,
  },
};

export default nextConfig;
