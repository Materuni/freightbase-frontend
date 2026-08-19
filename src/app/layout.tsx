import "./globals.css";
import type { Metadata } from "next";
import { Outfit } from "next/font/google";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Freightbase — Multi-tenant operations platform for clearing & freight",
  description: "Freightbase gives every clearing, forwarding and transport company its own isolated workspace: clients, fleet, trips, clearance files, invoices and fuel, all on one platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={outfit.variable}>
      <body>{children}</body>
    </html>
  );
}
