import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getBaseUrl, getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tenant = await getTenant();
  const base = await getBaseUrl();
  const items = await db.menuItem.findMany({
    where: { tenantId: tenant.id, category: { active: true } },
    select: { slug: true, updatedAt: true, image: true },
  });
  const entry = (path: string, lastModified: Date, priority: number, images?: string[]) => ({
    url: `${base}/${tenant.defaultLocale}${path}`,
    lastModified,
    priority,
    images,
    alternates: { languages: Object.fromEntries(tenant.locales.map((l) => [l, `${base}/${l}${path}`])) },
  });
  return [
    entry("", tenant.updatedAt, 1),
    entry("/menu", tenant.updatedAt, 0.9),
    ...items.map((i) => entry(`/menu/${i.slug}`, i.updatedAt, 0.7, i.image?.startsWith("http") ? [i.image] : undefined)),
  ];
}
