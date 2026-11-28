import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { toItemDTO } from "@/lib/menu";
import type { L } from "@/lib/types";
import { deleteItemAction } from "../../../actions";
import { ItemForm } from "../ItemForm";

export default async function EditItem({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const [row, categories] = await Promise.all([
    db.menuItem.findFirst({
      where: { id, tenantId: tenant.id },
      include: { optionGroups: { orderBy: { sort: "asc" }, include: { options: { orderBy: { sort: "asc" } } } } },
    }),
    db.category.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } }),
  ]);
  if (!row) notFound();
  const item = toItemDTO(row);
  return (
    <>
      <PageHeader
        title={tr(item.name, "en")}
        subtitle={`/${tenant.defaultLocale}/menu/${item.slug}`}
        actions={
          <form action={deleteItemAction}>
            <input type="hidden" name="id" value={item.id} />
            <button className="rounded-xl px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">Delete dish</button>
          </form>
        }
      />
      <ItemForm costPrice={row.costPrice} tenant={tenant} branches={(await db.branch.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } })).map((b) => ({ id: b.id, name: tr(b.name as L, "en") }))} item={item} categories={categories.map((c) => ({ id: c.id, name: c.name as L }))} />
    </>
  );
}
