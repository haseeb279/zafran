import "../globals.css";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { redirect } from "next/navigation";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { StoreProvider } from "@/components/store/StoreProvider";
import { ThemeStyle } from "@/components/store/ThemeStyle";
import { getDict } from "@/lib/dictionaries";
import { dirOf, isLocale, tr } from "@/lib/i18n";
import { getActiveProvider } from "@/lib/payments";
import { getBranches } from "@/lib/branch";
import { canSendOtp } from "@/lib/notify";
import { TableDock } from "@/components/store/TableDock";
import { buildMetadata } from "@/lib/seo";
import { getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const tenant = await getTenant();
  return buildMetadata(tenant, (isLocale(locale) ? locale : tenant.defaultLocale) as Locale);
}

export async function generateViewport(): Promise<Viewport> {
  const tenant = await getTenant();
  return { themeColor: tenant.theme.background, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function LocaleLayout({ children, params }: P & { children: React.ReactNode }) {
  const { locale: raw } = await params;
  const tenant = await getTenant();
  if (!isLocale(raw) || !tenant.locales.includes(raw)) redirect(`/${tenant.defaultLocale}`);
  const locale = raw;
  const dict = getDict(locale);
  const [online, branches, otpAvailable] = await Promise.all([getActiveProvider(tenant).then(Boolean), getBranches(tenant.id), canSendOtp(tenant)]);
  const announcement = tr(tenant.content.announcement, locale);

  return (
    <html lang={locale} dir={dirOf(locale)} style={{ ["--header-h" as string]: announcement ? "7rem" : "5rem" }}>
      <head>
        <ThemeStyle theme={tenant.theme} />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body className="min-h-dvh bg-bg font-body text-ink antialiased">
        {tenant.seo.gaId && /^G-[A-Z0-9]+$/.test(tenant.seo.gaId) && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${tenant.seo.gaId}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${tenant.seo.gaId}');`}
            </Script>
          </>
        )}
        <StoreProvider
          value={{
            locale,
            dict,
            currency: tenant.currency,
            settings: tenant.settings,
            onlinePayment: online,
            tenantName: tenant.name,
            branches: branches.map((b) => ({ id: b.id, name: tr(b.name, locale) })),
            otpAvailable,
          }}
        >
          <Header tenant={tenant} locale={locale} dict={dict} announcement={announcement} />
          <main>{children}</main>
          <Footer tenant={tenant} locale={locale} dict={dict} />
          <CartDrawer />
          <TableDock />
        </StoreProvider>
      </body>
    </html>
  );
}
