import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoLandingPage } from "@/components/marketing/SeoLandingPage";
import { absoluteUrl, organizationSchema, publicMetadata, safeJsonLd, softwareSchema } from "@/lib/seo";
import { SEO_LANDING_PAGE_BY_SLUG, SEO_LANDING_PAGES } from "@/lib/seoLandingPages";

export const dynamicParams = false;

export function generateStaticParams() {
  return SEO_LANDING_PAGES.map(({ slug }) => ({ seoSlug: slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ seoSlug: string }> }): Promise<Metadata> {
  const { seoSlug } = await params;
  const page = SEO_LANDING_PAGE_BY_SLUG.get(seoSlug);
  if (!page) return {};
  return publicMetadata({ title: page.title, description: page.description, path: `/${page.slug}` });
}

export default async function SeoPage({ params }: { params: Promise<{ seoSlug: string }> }) {
  const { seoSlug } = await params;
  const page = SEO_LANDING_PAGE_BY_SLUG.get(seoSlug);
  if (!page) notFound();

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: page.eyebrow, item: absoluteUrl(`/${page.slug}`) },
    ],
  };
  const pageSoftwareSchema = {
    ...softwareSchema,
    url: absoluteUrl(`/${page.slug}`),
    description: page.description,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd([organizationSchema, pageSoftwareSchema, breadcrumbSchema]) }} />
      <SeoLandingPage page={page} />
    </>
  );
}
