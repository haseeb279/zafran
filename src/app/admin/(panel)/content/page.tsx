import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/ImageField";
import { Card, Field, LocalizedField, PageHeader, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { weekdayName } from "@/lib/hours";
import { saveContentAction } from "../../actions";

export default async function ContentAdmin() {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const c = tenant.content;
  const ls = tenant.locales;
  return (
    <>
      <PageHeader title="Website content" subtitle="Every text block, in every language you serve." />
      <ActionForm action={saveContentAction} className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Hero">
            <LocalizedField name="tagline" label="Eyebrow / tagline" locales={ls} value={c.tagline} />
            <LocalizedField name="heroTitle" label="Headline" locales={ls} value={c.heroTitle} required />
            <LocalizedField name="heroSubtitle" label="Sub-headline" locales={ls} value={c.heroSubtitle} textarea rows={2} />
            <LocalizedField name="announcement" label="Announcement bar" locales={ls} value={c.announcement} hint="e.g. Ramadan iftar menu now available · leave blank to hide" />
          </Card>
          <Card title="Our story">
            <LocalizedField name="aboutTitle" label="Title" locales={ls} value={c.aboutTitle} />
            <LocalizedField name="aboutBody" label="Story" locales={ls} value={c.aboutBody} textarea rows={6} hint="Separate paragraphs with a blank line." />
          </Card>
          <Card title="Contact & location" description="Brand-level contact. Each branch has its own address, phone and hours under Branches — those are what guests see.">
            <LocalizedField name="address" label="Address" locales={ls} value={c.address} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone"><input name="phone" defaultValue={c.phone} dir="ltr" className={inputCls} /></Field>
              <Field label="WhatsApp"><input name="whatsapp" defaultValue={c.whatsapp} dir="ltr" className={inputCls} /></Field>
              <Field label="Email"><input name="email" type="email" defaultValue={c.email} className={inputCls} /></Field>
              <Field label="Instagram URL"><input name="instagram" defaultValue={c.instagram} className={inputCls} /></Field>
            </div>
            <Field label="Google Maps link"><input name="mapUrl" defaultValue={c.mapUrl} className={inputCls} /></Field>
          </Card>
          <Card title="Opening hours" description={`In ${tenant.timezone}. Closing after midnight is fine (e.g. 12:00 → 01:00).`}>
            <div className="divide-y divide-stone-100">
              {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                const h = c.hours.find((x) => x.day === d) ?? { day: d, open: "12:00", close: "23:00" };
                return (
                  <div key={d} className="flex flex-wrap items-center gap-3 py-2.5">
                    <span className="w-28 text-sm font-medium">{weekdayName(d, "en")}</span>
                    <input type="time" name={`hours.${d}.open`} defaultValue={h.open} className={`${inputCls} w-32`} />
                    <span className="text-stone-400">→</span>
                    <input type="time" name={`hours.${d}.close`} defaultValue={h.close} className={`${inputCls} w-32`} />
                    <label className="flex items-center gap-2 text-sm text-stone-600">
                      <input type="checkbox" name={`hours.${d}.closed`} defaultChecked={h.closed} className="accent-amber-600" /> Closed
                    </label>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card><ImageField name="heroImage" label="Hero image" defaultValue={c.heroImage} aspect="aspect-[16/10]" /></Card>
          <Card><ImageField name="aboutImage" label="Story image" defaultValue={c.aboutImage} aspect="aspect-[4/5]" /></Card>
          <SubmitButton className="w-full py-3">Publish content</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
