import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ColorField } from "@/components/admin/ColorField";
import { ImageField } from "@/components/admin/ImageField";
import { ThemePresets } from "@/components/admin/ThemePresets";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { FONT_OPTIONS } from "@/components/store/ThemeStyle";
import { requireAdmin } from "@/lib/auth";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n";
import { fromMinor } from "@/lib/money";
import { saveSettingsAction } from "../../actions";

const CURRENCIES = ["QAR", "AED", "SAR", "KWD", "BHD", "OMR", "PKR", "INR", "GBP", "USD", "EUR"];

export default async function SettingsAdmin() {
  const { tenant } = await requireAdmin(["OWNER"]);
  const t = tenant.theme;
  const s = tenant.settings;
  const m = (v?: number) => fromMinor(v, tenant.currency);
  const colors: [keyof typeof t, string][] = [
    ["primary", "Primary (gold)"],
    ["accent", "Accent"],
    ["background", "Background"],
    ["surface", "Surface / cards"],
    ["text", "Text"],
    ["muted", "Muted text"],
  ];

  return (
    <>
      <PageHeader title="Brand & ordering" subtitle="This is what makes each white-label deployment unique." />
      <ActionForm action={saveSettingsAction} className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Identity">
            <Field label="Restaurant name"><input name="name" defaultValue={tenant.name} required className={inputCls} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Currency">
                <select name="currency" defaultValue={tenant.currency} className={inputCls}>
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Timezone"><input name="timezone" defaultValue={tenant.timezone} className={inputCls} /></Field>
            </div>
          </Card>

          <Card title="Look & feel" description="Pick a preset, then fine-tune.">
            <ThemePresets />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {colors.map(([k, label]) => (
                <ColorField key={k} name={k} label={label} defaultValue={t[k] as string} />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Display font">
                <select name="fontDisplay" defaultValue={t.fontDisplay} className={inputCls}>
                  {FONT_OPTIONS.display.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Body font">
                <select name="fontBody" defaultValue={t.fontBody} className={inputCls}>
                  {FONT_OPTIONS.body.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Corner radius (px)"><input name="radius" type="number" min={0} max={40} defaultValue={parseInt(t.radius)} className={inputCls} /></Field>
            </div>
            <p className="text-xs text-stone-500">Arabic and Urdu automatically use Amiri / IBM Plex Sans Arabic / Noto Nastaliq Urdu with right-to-left layout.</p>
          </Card>

          <Card title="Languages">
            <div className="flex flex-wrap gap-5">
              {LOCALES.map((l) => (
                <label key={l} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="locales" value={l} defaultChecked={tenant.locales.includes(l)} className="size-4 accent-amber-600" />
                  {LOCALE_LABELS[l]}
                </label>
              ))}
            </div>
            <Field label="Default language">
              <select name="defaultLocale" defaultValue={tenant.defaultLocale} className={inputCls}>
                {LOCALES.map((l) => <option key={l} value={l}>{LOCALE_LABELS[l]}</option>)}
              </select>
            </Field>
          </Card>

          <Card title="Ordering rules" description={`Amounts in ${tenant.currency}.`}>
            <Toggle name="acceptingOrders" label="Accept online orders" hint="Turn off during holidays or when the kitchen is slammed" defaultChecked={s.acceptingOrders} />
            <div className="flex flex-wrap gap-5">
              {(["delivery", "pickup", "dine_in"] as const).map((md) => (
                <label key={md} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="modes" value={md} defaultChecked={s.modes.includes(md)} className="size-4 accent-amber-600" />
                  {md.replace("_", "-")}
                </label>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Delivery fee"><input name="deliveryFee" type="number" step="any" defaultValue={m(s.deliveryFee)} className={inputCls} /></Field>
              <Field label="Free delivery over" hint="Blank = never"><input name="freeDeliveryOver" type="number" step="any" defaultValue={m(s.freeDeliveryOver)} className={inputCls} /></Field>
              <Field label="Minimum order"><input name="minOrder" type="number" step="any" defaultValue={m(s.minOrder)} className={inputCls} /></Field>
              <Field label="Tax / VAT %"><input name="taxRate" type="number" step="any" defaultValue={s.taxRate} className={inputCls} /></Field>
              <Field label="Prep time (min)"><input name="prepMinutes" type="number" defaultValue={s.prepMinutes} className={inputCls} /></Field>
              <Field label="Country dialling code"><input name="countryCode" defaultValue={s.countryCode} className={inputCls} /></Field>
            </div>
            <Toggle name="taxInclusive" label="Menu prices include tax" defaultChecked={s.taxInclusive} />
            <Toggle name="cashEnabled" label="Allow cash / card on arrival" defaultChecked={s.cashEnabled} />
            <fieldset className="rounded-xl border border-stone-200 p-4">
              <legend className="px-1 text-sm font-medium">Dine-in payment</legend>
              <label className="flex items-start gap-3 py-1.5 text-sm">
                <input type="radio" name="dineInPayment" value="end" defaultChecked={s.dineInPayment === "end"} className="mt-1 accent-amber-600" />
                <span><b>Pay at the end</b> — guests order freely all evening; one running bill per table, paid at the counter or online (whole or split).</span>
              </label>
              <label className="flex items-start gap-3 py-1.5 text-sm">
                <input type="radio" name="dineInPayment" value="upfront" defaultChecked={s.dineInPayment === "upfront"} className="mt-1 accent-amber-600" />
                <span><b>Pay when ordering</b> — every order from the table is paid on the phone before it reaches the kitchen.</span>
              </label>
            </fieldset>
          </Card>
        </div>
        <div className="space-y-6">
          <Card><ImageField name="logoUrl" label="Logo (transparent PNG/SVG)" defaultValue={t.logoUrl} aspect="aspect-[3/1]" /></Card>
          <Card><ImageField name="faviconUrl" label="Favicon / app icon (512×512)" defaultValue={t.faviconUrl} aspect="aspect-square" /></Card>
          <SubmitButton className="w-full py-3">Save brand & rules</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
