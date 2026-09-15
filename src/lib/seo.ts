import type { Metadata } from "next";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://shehena.co.tz"
).replace(/\/$/, "");

export const SITE_NAME = "Shehena";
export const DEFAULT_OG_IMAGE = "/img/sector-transit.webp";

/**
 * Google Search Console verification token for the property.
 *
 * Not a secret: it is served in the `<head>` of every page, and its only use is
 * proving domain ownership to Google. Kept here as a literal rather than an
 * env-only value because NEXT_PUBLIC_* vars are inlined at image build time and
 * would have to be threaded through Docker build args + CI to survive a deploy
 * — an empty string there silently drops the tag and un-verifies the property.
 * The env var still wins when set, so a second property can override it.
 */
export const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  "DVehpIgh1c7pWkoOKO3ZouGeSOe25ZyDb47C5ImRVEA";

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

export function publicMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const canonical = absoluteUrl(path);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: "en_TZ",
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      images: [
        {
          url: absoluteUrl(DEFAULT_OG_IMAGE),
          width: 1200,
          height: 900,
          alt: "Shehena logistics management software for East African operators",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl(DEFAULT_OG_IMAGE)],
    },
  };
}

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: absoluteUrl("/brand/mark-primary.svg"),
  },
  areaServed: [
    { "@type": "Country", name: "Tanzania" },
    { "@type": "Place", name: "East Africa" },
  ],
};

export const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": `${SITE_URL}/#software`,
  name: SITE_NAME,
  url: SITE_URL,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Logistics Management Software",
  operatingSystem: "Web",
  description:
    "Logistics management software for clearing, forwarding, transport and haulage companies in Tanzania and East Africa.",
  publisher: { "@id": `${SITE_URL}/#organization` },
  offers: [
    {
      "@type": "Offer",
      name: "Essential",
      price: "60000",
      priceCurrency: "TZS",
      url: `${SITE_URL}/#pricing`,
    },
    {
      "@type": "Offer",
      name: "Operations",
      price: "120000",
      priceCurrency: "TZS",
      url: `${SITE_URL}/#pricing`,
    },
  ],
};
