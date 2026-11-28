import type { MetadataRoute } from "next";
import { tr } from "@/lib/i18n";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Per-tenant PWA manifest: customers can "install" each restaurant today, before the native app ships. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTenant();
  const icon = t.theme.logoUrl || "/icon.svg";
  return {
    name: t.name,
    short_name: t.name.slice(0, 12),
    description: tr(t.seo.description, t.defaultLocale),
    start_url: `/${t.defaultLocale}`,
    display: "standalone",
    background_color: t.theme.background,
    theme_color: t.theme.background,
    lang: t.defaultLocale,
    icons: [
      { src: icon, sizes: "any", type: icon.endsWith(".svg") ? "image/svg+xml" : "image/png", purpose: "any" },
    ],
  };
}
