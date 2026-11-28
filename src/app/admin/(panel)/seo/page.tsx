import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/ImageField";
import { Card, Field, LocalizedField, PageHeader, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { tr } from "@/lib/i18n";
import { getBaseUrl } from "@/lib/tenant";
import { saveSeoAction } from "../../actions";

export default async function SeoAdmin() {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const s = tenant.seo;
  const base = await getBaseUrl();
  const title = tr(s.title, tenant.defaultLocale) || tenant.name;
  const desc = tr(s.description, tenant.defaultLocale);

  return (
    <>
      <PageHeader title="SEO & analytics" subtitle="Handled automatically: sitemap, robots.txt, hreflang, canonical URLs, Open Graph, Restaurant / Menu / MenuItem schema." />
      <ActionForm action={saveSeoAction} className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Google preview">
            <div className="rounded-xl border border-stone-200 p-4">
              <p className="text-xs text-stone-500">{base.replace(/^https?:\/\//, "")} › {tenant.defaultLocale}</p>
              <p className="mt-1 text-lg text-[#1a0dab]">{title.slice(0, 60)}</p>
              <p className="text-sm text-stone-600">{desc.slice(0, 160) || "Add a meta description below."}</p>
            </div>
          </Card>
          <Card title="Meta tags">
            <LocalizedField name="title" label="Site title" locales={tenant.locales} value={s.title} hint="≈ 50–60 characters. e.g. “Dastarkhwan — Indian, Pakistani & Arabic Fine Dining in Doha”" />
            <LocalizedField name="description" label="Meta description" locales={tenant.locales} value={s.description} textarea rows={2} hint="≈ 140–160 characters." />
            <Field label="Keywords" hint="Comma-separated"><input name="keywords" defaultValue={s.keywords.join(", ")} className={inputCls} /></Field>
          </Card>
          <Card title="Structured data">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cuisines" hint="Comma-separated"><input name="cuisines" defaultValue={s.cuisines.join(", ")} className={inputCls} /></Field>
              <Field label="Price range">
                <select name="priceRange" defaultValue={s.priceRange} className={inputCls}>
                  {["$", "$$", "$$$", "$$$$"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Latitude"><input name="lat" defaultValue={s.geo?.lat} className={inputCls} /></Field>
              <Field label="Longitude"><input name="lng" defaultValue={s.geo?.lng} className={inputCls} /></Field>
            </div>
          </Card>
          <Card title="Integrations">
            <Field label="Google Search Console verification" hint="Only the content value of the meta tag"><input name="googleVerification" defaultValue={s.googleVerification} className={inputCls} /></Field>
            <Field label="Google Analytics 4 measurement ID"><input name="gaId" defaultValue={s.gaId} placeholder="G-XXXXXXXXXX" className={inputCls} /></Field>
            <p className="text-xs text-stone-500">Submit <code className="rounded bg-stone-100 px-1">{base}/sitemap.xml</code> in Search Console.</p>
          </Card>
        </div>
        <div className="space-y-6">
          <Card><ImageField name="ogImage" label="Social share image (1200×630)" defaultValue={s.ogImage} /></Card>
          <SubmitButton className="w-full py-3">Save SEO</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
