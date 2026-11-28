import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/ImageField";
import { OptionGroupsEditor } from "@/components/admin/OptionGroupsEditor";
import { Card, Field, LocalizedField, Toggle, inputCls } from "@/components/admin/ui";
import { TAG_KEYS } from "@/lib/dictionaries";
import { tr } from "@/lib/i18n";
import type { MenuItemDTO } from "@/lib/menu";
import { fractionDigits, fromMinor } from "@/lib/money";
import type { L, TenantView } from "@/lib/types";
import { saveItemAction } from "../../actions";

export function ItemForm({ tenant, item, categories, branches = [], costPrice }: { tenant: TenantView; item?: MenuItemDTO; categories: { id: string; name: L }[]; branches?: { id: string; name: string }[]; costPrice?: number | null }) {
  const ls = tenant.locales;
  return (
    <ActionForm action={saveItemAction} className="grid gap-6 xl:grid-cols-[1fr_380px]">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="space-y-6">
        <Card title="Dish">
          <LocalizedField name="name" label="Name" locales={ls} value={item?.name} required />
          <LocalizedField name="description" label="Description" locales={ls} value={item?.description} textarea hint="Describe flavour, technique and origin — it also feeds Google." />
        </Card>
        <Card title="Pricing" description={`All prices in ${tenant.currency}.`}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price">
              <input name="price" type="number" step="any" min="0" required defaultValue={fromMinor(item?.price, tenant.currency)} className={inputCls} />
            </Field>
            <Field label="Compare-at price" hint="Shows as struck-through">
              <input name="compareAtPrice" type="number" step="any" min="0" defaultValue={fromMinor(item?.compareAtPrice, tenant.currency)} className={inputCls} />
            </Field>
            <Field label="Food cost" hint="Private — powers menu-engineering profit analysis">
              <input name="costPrice" type="number" step="any" min="0" defaultValue={fromMinor(costPrice, tenant.currency)} className={inputCls} />
            </Field>
          </div>
          <Field label="Calories">
            <input name="calories" type="number" min="0" defaultValue={item?.calories ?? ""} className={`${inputCls} max-w-40`} />
          </Field>
        </Card>
        <Card title="Options & add-ons" description="Sizes, spice level, extra naan, sauces…">
          <OptionGroupsEditor locales={ls} initial={item?.optionGroups ?? []} digits={fractionDigits(tenant.currency)} />
        </Card>
        <Card title="Search engine listing" description="Optional — falls back to the dish name and description.">
          <LocalizedField name="seoTitle" label="SEO title" locales={ls} value={item?.seoTitle} />
          <LocalizedField name="seoDescription" label="Meta description" locales={ls} value={item?.seoDescription} textarea rows={2} />
          <Field label="URL slug" hint="Leave blank to generate from the English name.">
            <input name="slug" defaultValue={item?.slug} className={inputCls} dir="ltr" />
          </Field>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <ImageField name="image" label="Photo" defaultValue={item?.image} aspect="aspect-[4/3]" />
        </Card>
        <Card title="Organisation">
          <Field label="Category">
            <select name="categoryId" defaultValue={item?.categoryId} required className={inputCls}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{tr(c.name, "en")}</option>
              ))}
            </select>
          </Field>
          <Field label="Sort order"><input name="sort" type="number" defaultValue={item?.sort ?? 0} className={inputCls} /></Field>
          <Toggle name="available" label="In stock" defaultChecked={item?.available ?? true} />
          <Toggle name="featured" label="Signature dish" hint="Shown on the home page" defaultChecked={item?.featured} />
          {branches.length > 1 && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-stone-700">Sold out at</legend>
              <div className="space-y-1.5">
                {branches.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="soldOutAt" value={b.id} defaultChecked={item?.unavailableAt.includes(b.id)} className="size-4 accent-amber-600" />
                    {b.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </Card>
        <Card title="Labels">
          <div className="grid grid-cols-2 gap-2">
            {TAG_KEYS.map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="tags" value={t} defaultChecked={item?.tags.includes(t)} className="size-4 accent-amber-600" />
                {t.replace("_", " ")}
              </label>
            ))}
          </div>
          <Toggle name="spiceAdjustable" label="Guests can choose Mild / Normal / Spicy" hint="Turn off for desserts, drinks and breads" defaultChecked={item?.spiceAdjustable ?? true} />
          <Field label="Heat shown on menu">
            <select name="spiceLevel" defaultValue={item?.spiceLevel ?? 0} className={inputCls}>
              <option value={0}>None</option>
              <option value={1}>🌶 Mild</option>
              <option value={2}>🌶🌶 Medium</option>
              <option value={3}>🌶🌶🌶 Hot</option>
            </select>
          </Field>
        </Card>
        <SubmitButton className="w-full py-3">{item ? "Save dish" : "Create dish"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
