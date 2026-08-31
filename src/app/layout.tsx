import "./globals.css";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Archivo } from "next/font/google";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import { PLATFORM_NAME } from "@/lib/brand";

/** UI + body text across the product app and marketing site. */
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
  title: `${PLATFORM_NAME} — The operating system for logistics companies`,
  description: `Run your logistics company from one system. ${PLATFORM_NAME} connects clients, clearing files, fleet, drivers, trips, fuel, invoices and payments in one platform built for clearing, forwarding and transport businesses.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${archivo.variable}`} suppressHydrationWarning>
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
