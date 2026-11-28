import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, LocalizedField, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { L } from "@/lib/types";
import { deleteCategoryAction, saveCategoryAction, toggleItemAction } from "../../actions";

export default async function MenuAdmin() {
  const { tenant, user } = await requireAdmin();
  const canEdit = user.role !== "STAFF";
  const cats = await db.category.findMany({
    where: { tenantId: tenant.id },
    orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    include: { items: { orderBy: [{ sort: "asc" }, { createdAt: "asc" }] } },
  });

  return (
    <>
      <PageHeader
        title="Menu & prices"
        subtitle="Changes publish instantly to the website and app."
        actions={canEdit && <Link href="/admin/menu/new" className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">+ New dish</Link>}
      />

      <div className="space-y-6">
        {cats.map((c) => (
          <Card key={c.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-serif text-xl">{tr(c.name as L, "en")}</h2>
                {!c.active && <Badge tone="red">hidden</Badge>}
                {(c.fromTime || c.days.length > 0 || c.startDate) && (
                  <Badge tone="blue">◷ {c.fromTime && c.toTime ? `${c.fromTime}–${c.toTime}` : "scheduled"}{c.endDate ? ` until ${c.endDate.toISOString().slice(0, 10)}` : ""}</Badge>
                )}
                <span className="text-xs text-stone-400">{c.items.length} dishes</span>
              </div>
              {canEdit && (
                <details className="group relative">
                  <summary className="cursor-pointer list-none rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">Edit category</summary>
                  <div className="absolute end-0 z-20 mt-2 w-[min(90vw,420px)] rounded-2xl border border-stone-200 bg-white p-5 shadow-xl">
                    <ActionForm action={saveCategoryAction} className="space-y-4">
                      <input type="hidden" name="id" value={c.id} />
                      <LocalizedField name="name" label="Name" locales={tenant.locales} value={c.name as L} required />
                      <LocalizedField name="description" label="Description" locales={tenant.locales} value={c.description as L} />
                      <div className="flex items-end gap-4">
                        <label className="text-sm">Sort<input name="sort" type="number" defaultValue={c.sort} className={`${inputCls} w-24`} /></label>
                        <Toggle name="active" label="Visible" defaultChecked={c.active} />
                      </div>
                      <fieldset className="space-y-3 rounded-xl bg-stone-50 p-3">
                        <legend className="px-1 text-sm font-medium">Serving schedule <span className="font-normal text-stone-500">(optional)</span></legend>
                        <div className="flex flex-wrap gap-1.5">
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                            <label key={d} className="flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs">
                              <input type="checkbox" name="days" value={i} defaultChecked={c.days.includes(i)} className="accent-amber-600" />
                              {d}
                            </label>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <input type="time" name="fromTime" defaultValue={c.fromTime ?? ""} className={`${inputCls} !py-1.5`} />
                          <span>→</span>
                          <input type="time" name="toTime" defaultValue={c.toTime ?? ""} className={`${inputCls} !py-1.5`} />
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <input type="date" name="startDate" defaultValue={c.startDate?.toISOString().slice(0, 10) ?? ""} className={`${inputCls} !py-1.5`} />
                          <span>→</span>
                          <input type="date" name="endDate" defaultValue={c.endDate?.toISOString().slice(0, 10) ?? ""} className={`${inputCls} !py-1.5`} />
                        </div>
                        <p className="text-[11px] text-stone-500">e.g. Breakfast 07:00–11:30 · Iftar 17:30–21:00 with Ramadan dates · Suhoor 22:00–03:30 · Weekend brunch Fri+Sat. No days = every day.</p>
                      </fieldset>
                      <SubmitButton>Save category</SubmitButton>
                    </ActionForm>
                    {c.items.length === 0 && (
                      <form action={deleteCategoryAction} className="mt-3">
                        <input type="hidden" name="id" value={c.id} />
                        <button className="text-xs text-red-600 hover:underline">Delete empty category</button>
                      </form>
                    )}
                  </div>
                </details>
              )}
            </div>
            <div className="divide-y divide-stone-100">
              {c.items.map((i) => (
                <div key={i.id} className="flex items-center gap-4 py-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image && <img src={i.image} alt="" className="size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{tr(i.name as L, "en")}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {i.featured && <Badge tone="amber">signature</Badge>}
                      {i.tags.slice(0, 3).map((t) => <Badge key={t}>{t.replace("_", " ")}</Badge>)}
                    </div>
                  </div>
                  <span className="tabular-nums text-sm font-semibold">{formatMoney(i.price, tenant.currency)}</span>
                  <form action={toggleItemAction}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="field" value="available" />
                    <button className={`rounded-full px-3 py-1 text-xs font-semibold ${i.available ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`} title="Toggle availability">
                      {i.available ? "In stock" : "Sold out"}
                    </button>
                  </form>
                  {canEdit && <Link href={`/admin/menu/${i.id}`} className="rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100">Edit</Link>}
                </div>
              ))}
            </div>
          </Card>
        ))}

        {canEdit && (
          <Card title="New category" description="e.g. Tandoor, Biryani & Rice, Mezze, Desserts">
            <ActionForm action={saveCategoryAction} className="space-y-4">
              <LocalizedField name="name" label="Name" locales={tenant.locales} required />
              <input type="hidden" name="sort" value={cats.length} />
              <SubmitButton>Add category</SubmitButton>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
