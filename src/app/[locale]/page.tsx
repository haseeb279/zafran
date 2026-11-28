import Image from "next/image";
import Link from "next/link";
import { DishCard } from "@/components/store/DishCard";
import { Reveal } from "@/components/store/Reveal";
import { getDict } from "@/lib/dictionaries";
import { isOpenNow, weekdayName } from "@/lib/hours";
import { tr } from "@/lib/i18n";
import { getFeatured } from "@/lib/menu";
import { getBranches, type BranchDTO } from "@/lib/branch";
import type { Dict } from "@/lib/dictionaries";
import { jsonLd } from "@/lib/seo";
import { getBaseUrl, getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

function Medallion() {
  return (
    <svg viewBox="0 0 400 400" aria-hidden className="pointer-events-none absolute -end-[12vw] top-1/2 hidden w-[min(62vw,820px)] -translate-y-1/2 text-primary opacity-30 md:block">
      <g fill="none" stroke="currentColor" strokeWidth="0.6" className="origin-center animate-[spin_180s_linear_infinite]">
        {[0, 15, 30, 45, 60, 75].map((r) => (
          <rect key={r} x="80" y="80" width="240" height="240" transform={`rotate(${r} 200 200)`} />
        ))}
        <circle cx="200" cy="200" r="190" />
        <circle cx="200" cy="200" r="170" strokeDasharray="2 6" />
        <circle cx="200" cy="200" r="60" />
        <circle cx="200" cy="200" r="36" />
      </g>
    </svg>
  );
}

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const tenant = await getTenant();
  const dict = getDict(locale);
  const c = tenant.content;
  const [featured, branches] = await Promise.all([getFeatured(tenant.id, tenant.timezone, 6), getBranches(tenant.id)]);
  // Single source for locations: branches when configured, otherwise the brand contact block.
  const locations: BranchDTO[] = branches.length
    ? branches
    : [{ id: "main", slug: "main", name: { en: tenant.name }, address: c.address, phone: c.phone, whatsapp: c.whatsapp ?? null, mapUrl: c.mapUrl ?? null, lat: null, lng: null, hours: c.hours, acceptingOrders: true }];
  const open = locations.some((b) => isOpenNow(b.hours, tenant.timezone));
  const base = await getBaseUrl();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: tenant.name,
    url: `${base}/${locale}`,
    image: tenant.seo.ogImage || c.heroImage || undefined,
    telephone: locations[0].phone || undefined,
    email: c.email || undefined,
    servesCuisine: tenant.seo.cuisines,
    priceRange: tenant.seo.priceRange,
    hasMenu: `${base}/${locale}/menu`,
    acceptsReservations: true,
    address: { "@type": "PostalAddress", streetAddress: tr(locations[0].address, locale) },
    geo: tenant.seo.geo ? { "@type": "GeoCoordinates", latitude: tenant.seo.geo.lat, longitude: tenant.seo.geo.lng } : undefined,
    department:
      locations.length > 1
        ? locations.map((b) => ({ "@type": "Restaurant", name: `${tenant.name} — ${tr(b.name, locale)}`, telephone: b.phone || undefined, address: { "@type": "PostalAddress", streetAddress: tr(b.address, locale) } }))
        : undefined,
    openingHoursSpecification: locations[0].hours
      .filter((h) => !h.closed)
      .map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${weekdayName(h.day, "en")}`,
        opens: h.open,
        closes: h.close,
      })),
    potentialAction: { "@type": "OrderAction", target: `${base}/${locale}/menu` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />

      {/* HERO */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        {c.heroImage ? (
          <Image src={c.heroImage} alt="" fill priority sizes="100vw" className="kenburns object-cover opacity-70" />
        ) : (
          <>
            <div className="pattern absolute inset-0 opacity-[0.06]" />
            <div className="glow absolute inset-0" />
            <Medallion />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-bg/10" />
        <div className="container-x relative pb-[12vh] pt-40">
          <p className="eyebrow fade-up">{tr(c.tagline, locale)}</p>
          <h1 className="fade-up mt-6 max-w-5xl font-display text-[clamp(3rem,9vw,8.5rem)] leading-[0.92]" style={{ animationDelay: "120ms" }}>
            {tr(c.heroTitle, locale)}
          </h1>
          <p className="fade-up mt-8 max-w-xl text-lg leading-relaxed text-ink/75" style={{ animationDelay: "260ms" }}>
            {tr(c.heroSubtitle, locale)}
          </p>
          <div className="fade-up mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: "380ms" }}>
            <Link href={`/${locale}/menu`} className="btn btn-primary">{dict.orderOnline} →</Link>
            <Link href={`/${locale}/menu`} className="btn btn-ghost">{dict.viewMenu}</Link>
            <span className="ms-2 inline-flex items-center gap-2 text-sm text-muted">
              <span className={`size-2 rounded-full ${open ? "bg-emerald-400 shadow-[0_0_12px] shadow-emerald-400" : "bg-red-400"}`} />
              {open ? dict.openNow : dict.closedNow}
            </span>
          </div>
        </div>
      </section>

      {/* SIGNATURE */}
      {featured.length > 0 && (
        <section className="container-x py-28">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{tenant.name}</p>
            <h2 className="mt-4 font-display text-5xl md:text-6xl">{dict.signature}</h2>
            <p className="mt-5 text-muted">{dict.signatureSub}</p>
          </Reveal>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((item, i) => (
              <Reveal key={item.id} delay={(i % 3) * 120}>
                <DishCard item={item} variant="tall" />
              </Reveal>
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link href={`/${locale}/menu`} className="btn btn-ghost">{dict.fullMenu}</Link>
          </div>
        </section>
      )}

      {/* ABOUT */}
      <section id="about" className="relative scroll-mt-[var(--header-h)] overflow-hidden py-28">
        <div className="container-x grid items-center gap-16 lg:grid-cols-2">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-[calc(var(--r-brand)*2)]">
            {c.aboutImage ? (
              <Image src={c.aboutImage} alt={tr(c.aboutTitle, locale)} fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
            ) : (
              <div className="absolute inset-0 bg-surface">
                <div className="pattern absolute inset-0 opacity-20" />
              </div>
            )}
            <div className="absolute inset-4 rounded-[calc(var(--r-brand)*1.6)] border border-primary/30" />
          </Reveal>
          <Reveal delay={150}>
            <p className="eyebrow">{dict.about}</p>
            <h2 className="mt-4 font-display text-5xl leading-tight md:text-6xl">{tr(c.aboutTitle, locale)}</h2>
            <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/75">
              {tr(c.aboutBody, locale)
                .split(/\n{2,}/)
                .map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </Reveal>
        </div>
      </section>

      {/* VISIT */}
      <section id="visit" className="container-x scroll-mt-[var(--header-h)] py-20">
        <Reveal className="mb-10 text-center">
          <p className="eyebrow">{dict.visit}</p>
          <h2 className="mt-4 font-display text-4xl md:text-5xl">{dict.location}</h2>
        </Reveal>
        <div className={`grid gap-6 ${locations.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {locations.map((b, i) => (
            <Reveal key={b.id} delay={i * 100}>
              <Location b={b} locale={locale} dict={dict} showName={locations.length > 1} tz={tenant.timezone} />
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

function Location({ b, locale, dict, showName, tz }: { b: BranchDTO; locale: Locale; dict: Dict; showName: boolean; tz: string }) {
  const open = isOpenNow(b.hours, tz);
  return (
    <div className="card relative grid h-full gap-10 overflow-hidden p-8 md:grid-cols-2 md:p-12">
      <div className="pattern pointer-events-none absolute -end-20 -top-20 size-80 opacity-10" />
      <div>
        {showName && <h3 className="font-display text-3xl">{tr(b.name, locale)}</h3>}
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
          <span className={`size-2 rounded-full ${open ? "bg-emerald-400" : "bg-red-400"}`} />
          {open ? dict.openNow : dict.closedNow}
        </p>
        <p className="mt-5 text-lg text-ink/80">{tr(b.address, locale)}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {b.phone && <a href={`tel:${b.phone}`} className="btn btn-primary !px-5 !py-3">{dict.callUs}</a>}
          {b.whatsapp && <a href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="btn btn-ghost !px-5 !py-3">{dict.whatsapp}</a>}
          {b.mapUrl && <a href={b.mapUrl} target="_blank" rel="noopener" className="btn btn-ghost !px-5 !py-3">{dict.directions}</a>}
        </div>
      </div>
      <div>
        <p className="eyebrow mb-4">{dict.hours}</p>
        <dl className="divide-y divide-ink/10">
          {b.hours.map((h) => (
            <div key={h.day} className="flex justify-between py-2.5 text-sm">
              <dt className="text-ink/80">{weekdayName(h.day, locale)}</dt>
              <dd dir="ltr" className="tabular-nums text-muted">{h.closed ? dict.closed : `${h.open} – ${h.close}`}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
