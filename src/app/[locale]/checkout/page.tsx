import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { getDict } from "@/lib/dictionaries";
import { buildMetadata } from "@/lib/seo";
import { getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  return buildMetadata(await getTenant(), locale, { path: "/checkout", title: getDict(locale).checkout, noindex: true });
}

export default async function CheckoutPage({ params }: P) {
  const { locale } = await params;
  const dict = getDict(locale);
  return (
    <div className="container-x pt-36">
      <h1 className="mb-12 font-display text-5xl md:text-6xl">{dict.checkout}</h1>
      <CheckoutForm />
    </div>
  );
}
