import type { Metadata } from "next";
import { getBaseUrl } from "./tenant";
import { tr } from "./i18n";
import type { Locale, TenantView } from "./types";

interface Opts {
  path?: string; // without locale prefix, e.g. "/menu"
  title?: string;
  description?: string;
  image?: string | null;
  noindex?: boolean;
}

/** Canonical + hreflang + OpenGraph + Twitter, per tenant and locale. */
export async function buildMetadata(tenant: TenantView, locale: Locale, o: Opts = {}): Promise<Metadata> {
  const base = await getBaseUrl();
  const path = o.path ?? "";
  const siteTitle = tr(tenant.seo.title, locale) || tenant.name;
  const description = o.description || tr(tenant.seo.description, locale) || tr(tenant.content.heroSubtitle, locale);
  const image = o.image || tenant.seo.ogImage || tenant.content.heroImage;
  const languages = Object.fromEntries(tenant.locales.map((l) => [l, `/${l}${path}`]));
  return {
    metadataBase: new URL(base),
    title: o.title ? `${o.title} · ${tenant.name}` : siteTitle,
    description,
    keywords: tenant.seo.keywords,
    alternates: { canonical: `/${locale}${path}`, languages: { ...languages, "x-default": `/${tenant.defaultLocale}${path}` } },
    openGraph: {
      type: "website",
      siteName: tenant.name,
      title: o.title ?? siteTitle,
      description,
      locale,
      url: `/${locale}${path}`,
      images: image ? [{ url: image, width: 1200, height: 630 }] : undefined,
    },
    twitter: { card: "summary_large_image", title: o.title ?? siteTitle, description, images: image ? [image] : undefined },
    robots: o.noindex ? { index: false, follow: false } : { index: true, follow: true },
    verification: tenant.seo.googleVerification ? { google: tenant.seo.googleVerification } : undefined,
    icons: tenant.theme.faviconUrl ? { icon: tenant.theme.faviconUrl } : { icon: "/icon.svg" },
  };
}

export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
