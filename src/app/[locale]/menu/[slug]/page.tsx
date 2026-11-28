import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddButton } from "@/components/store/AddButton";
import { DishImage } from "@/components/store/DishImage";
import { Price } from "@/components/store/Price";
import { Tags } from "@/components/store/Tags";
import { getDict } from "@/lib/dictionaries";
import { tr } from "@/lib/i18n";
import { getItemBySlug } from "@/lib/menu";
import { fractionDigits } from "@/lib/money";
import { buildMetadata, jsonLd } from "@/lib/seo";
import { getBaseUrl, getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

type P = { params: Promise<{ locale: Locale; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  const tenant = await getTenant();
  const found = await getItemBySlug(tenant.id, slug);
  if (!found) return {};
  const { item } = found;
  return buildMetadata(tenant, locale, {
    path: `/menu/${slug}`,
    title: tr(item.seoTitle, locale) || tr(item.name, locale),
    description: tr(item.seoDescription, locale) || tr(item.description, locale),
    image: item.image,
  });
}

export default async function DishPage({ params }: P) {
  const { locale, slug } = await params;
  const tenant = await getTenant();
  const found = await getItemBySlug(tenant.id, slug, tenant.timezone);
  if (!found) notFound();
  const { item, category } = found;
  const dict = getDict(locale);
  const base = await getBaseUrl();
  const name = tr(item.name, locale);
  const d = fractionDigits(tenant.currency);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "MenuItem",
      name,
      description: tr(item.description, locale),
      image: item.image ?? undefined,
      nutrition: item.calories ? { "@type": "NutritionInformation", calories: `${item.calories} calories` } : undefined,
      offers: { "@type": "Offer", price: (item.price / 10 ** d).toFixed(d), priceCurrency: tenant.currency },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: tenant.name, item: `${base}/${locale}` },
        { "@type": "ListItem", position: 2, name: dict.menu, item: `${base}/${locale}/menu` },
        { "@type": "ListItem", position: 3, name, item: `${base}/${locale}/menu/${slug}` },
      ],
    },
  ];

  return (
    <div className="container-x pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <nav className="py-6 text-sm text-muted">
        <Link href={`/${locale}/menu`} className="hover:text-primary">← {dict.backToMenu}</Link>
      </nav>
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <DishImage src={item.image} alt={name} priority sizes="(max-width:1024px) 100vw, 50vw" className="aspect-square w-full rounded-[calc(var(--r-brand)*2)]" />
        <div>
          <p className="eyebrow">{tr(category.name, locale)}</p>
          <h1 className="mt-4 font-display text-5xl leading-tight md:text-7xl">{name}</h1>
          <div className="mt-6"><Tags tags={item.tags} spice={item.spiceLevel} dict={dict} max={6} /></div>
          <p className="mt-6 text-lg leading-relaxed text-ink/75">{tr(item.description, locale)}</p>
          {item.calories && <p className="mt-3 text-sm text-muted">{item.calories} {dict.kcal}</p>}
          <div className="mt-10 flex items-center gap-6">
            <span className="font-display text-4xl text-primary">
              <Price value={item.price} />
            </span>
            {item.compareAtPrice && item.compareAtPrice > item.price && (
              <s className="text-muted"><Price value={item.compareAtPrice} /></s>
            )}
          </div>
          <AddButton item={item} big className="mt-8" />
        </div>
      </div>
    </div>
  );
}
