import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import type { L } from "@/lib/types";
import { ItemForm } from "../ItemForm";

export default async function NewItem() {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const categories = await db.category.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } });
  if (!categories.length) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 p-12 text-center">
        <p>Create a category first.</p>
        <Link href="/admin/menu" className="mt-3 inline-block text-amber-700 underline">Go to menu</Link>
      </div>
    );
  }
  return (
    <>
      <PageHeader title="New dish" />
      <ItemForm tenant={tenant} branches={(await db.branch.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } })).map((b) => ({ id: b.id, name: tr(b.name as L, "en") }))} categories={categories.map((c) => ({ id: c.id, name: c.name as L }))} />
    </>
  );
}
