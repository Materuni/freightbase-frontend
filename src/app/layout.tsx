import "./globals.css";
import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import { PLATFORM_NAME } from "@/lib/brand";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: `${PLATFORM_NAME} — Multi-tenant operations platform for clearing & freight`,
  description: `${PLATFORM_NAME} gives every clearing, forwarding and transport company its own isolated workspace: clients, fleet, trips, clearance files, invoices and fuel, all on one platform.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
