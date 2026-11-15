import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Archivo, Inter } from "next/font/google";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import { PLATFORM_NAME } from "@/lib/brand";
import { DEFAULT_OG_IMAGE, GOOGLE_SITE_VERIFICATION, SITE_URL } from "@/lib/seo";

/** Text inside the product app (everything under AppShell) — see
 * "App typography" in globals.css. The same face Thosmamis moved to. */
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

/** Body text on the marketing site and the sign-in / sign-up pages. */
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

/**
 * Display face for marketing headings only — see .marketing in globals.css.
 *
 * Archivo is a variable grotesque carrying a width axis alongside weight, so
 * headlines can be set heavy and slightly condensed. That is what gives the
 * marketing pages their industrial, transport-poster voice; a normal-width
 * grotesque at the same size just reads like body copy scaled up.
 */
const archivo = Archivo({
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `Logistics Management Software Tanzania | ${PLATFORM_NAME}`,
  description: `Run your logistics company from one system. ${PLATFORM_NAME} manages clearing files, fleet, drivers, trips, fuel, invoicing and payments for logistics companies in Tanzania and East Africa.`,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_TZ",
    url: "/",
    siteName: PLATFORM_NAME,
    title: `Logistics Management Software Tanzania | ${PLATFORM_NAME}`,
    description: `Run your logistics company from one system. ${PLATFORM_NAME} manages clearing files, fleet, drivers, trips, fuel, invoicing and payments for logistics companies in Tanzania and East Africa.`,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 900, alt: "Shehena logistics management software for East African operators" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Logistics Management Software Tanzania | ${PLATFORM_NAME}`,
    description: `Run your logistics company from one system. ${PLATFORM_NAME} manages clearing files, fleet, drivers, trips, fuel, invoicing and payments for logistics companies in Tanzania and East Africa.`,
    images: [DEFAULT_OG_IMAGE],
  },
  verification: { google: GOOGLE_SITE_VERIFICATION },
  manifest: "/manifest.webmanifest",
  applicationName: PLATFORM_NAME,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    other: [{ rel: "mask-icon", url: "/safari-pinned-tab.svg", color: "#104B59" }],
  },
};

/* The address bar takes the brand teal on mobile. Split out from `metadata`
   because Next requires themeColor in its own export. */
export const viewport: Viewport = {
  themeColor: "#104B59",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${archivo.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      {/* Browser extensions can inject attributes (for example
          `cz-shortcut-listen`) before React hydrates the page. Suppress only
          this root-level attribute mismatch; application subtree mismatches
          still surface normally. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
