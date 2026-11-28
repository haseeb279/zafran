import type { Metadata } from "next";
import { MenuBrowser } from "@/components/store/MenuBrowser";
import { getDict } from "@/lib/dictionaries";
import { tr } from "@/lib/i18n";
import { getMenu } from "@/lib/menu";
import { fractionDigits } from "@/lib/money";
import { buildMetadata, jsonLd } from "@/lib/seo";
import { getBaseUrl, getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const tenant = await getTenant();
  return buildMetadata(tenant, locale, { path: "/menu", title: getDict(locale).menu });
}

export default async function MenuPage({ params }: P) {
  const { locale } = await params;
  const tenant = await getTenant();
  const dict = getDict(locale);
  const menu = await getMenu(tenant.id, tenant.timezone);
  const base = await getBaseUrl();
  const d = fractionDigits(tenant.currency);

  const schema = {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: `${tenant.name} — ${dict.menu}`,
    url: `${base}/${locale}/menu`,
    inLanguage: locale,
    hasMenuSection: menu.map((c) => ({
      "@type": "MenuSection",
      name: tr(c.name, locale),
      hasMenuItem: c.items.map((i) => ({
        "@type": "MenuItem",
        name: tr(i.name, locale),
        description: tr(i.description, locale),
        url: `${base}/${locale}/menu/${i.slug}`,
        image: i.image ?? undefined,
        suitableForDiet: [
          ...(i.tags.includes("vegetarian") ? ["https://schema.org/VegetarianDiet"] : []),
          ...(i.tags.includes("vegan") ? ["https://schema.org/VeganDiet"] : []),
          ...(i.tags.includes("halal") ? ["https://schema.org/HalalDiet"] : []),
          ...(i.tags.includes("gluten_free") ? ["https://schema.org/GlutenFreeDiet"] : []),
        ],
        offers: { "@type": "Offer", price: (i.price / 10 ** d).toFixed(d), priceCurrency: tenant.currency, availability: i.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
      })),
    })),
  };

  return (
    <div className="container-x pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <header className="py-12 text-center">
        <p className="eyebrow">{tenant.name}</p>
        <h1 className="mt-4 font-display text-6xl md:text-8xl">{dict.menu}</h1>
      </header>
      <MenuBrowser categories={menu} />
    </div>
  );
}
