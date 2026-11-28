import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { Card, Field, LocalizedField, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import type { DayHours, L } from "@/lib/types";
import { deleteBranchAction, saveBranchAction } from "../../../actions";

export default async function BranchEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { tenant } = await requireAdmin(["OWNER"]);
  const b = id === "new" ? null : await db.branch.findFirst({ where: { id, tenantId: tenant.id } });
  if (id !== "new" && !b) notFound();
  const total = await db.branch.count({ where: { tenantId: tenant.id } });
  const ls = tenant.locales;
  return (
    <>
      <PageHeader
        title={b ? tr(b.name as L, "en") : "New branch"}
        actions={
          b && total > 1 && (
            <form action={deleteBranchAction}>
              <input type="hidden" name="id" value={b.id} />
              <button className="rounded-xl px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">Delete branch</button>
            </form>
          )
        }
      />
      <ActionForm action={saveBranchAction} className="grid gap-6 xl:grid-cols-[1fr_340px]">
        {b && <input type="hidden" name="id" value={b.id} />}
        <div className="space-y-6">
          <Card title="Location">
            <LocalizedField name="name" label="Branch name" locales={ls} value={b?.name as L} required hint="e.g. West Bay, The Pearl, Lusail" />
            <LocalizedField name="address" label="Address" locales={ls} value={b?.address as L} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone"><input name="phone" defaultValue={b?.phone} dir="ltr" className={inputCls} /></Field>
              <Field label="WhatsApp"><input name="whatsapp" defaultValue={b?.whatsapp ?? ""} dir="ltr" className={inputCls} /></Field>
              <Field label="Latitude"><input name="lat" defaultValue={b?.lat ?? ""} className={inputCls} /></Field>
              <Field label="Longitude"><input name="lng" defaultValue={b?.lng ?? ""} className={inputCls} /></Field>
            </div>
            <Field label="Google Maps link"><input name="mapUrl" defaultValue={b?.mapUrl ?? ""} className={inputCls} /></Field>
          </Card>
          <Card title="Opening hours" description={`In ${tenant.timezone}. Closing after midnight is fine.`}>
            <HoursEditor hours={(b?.hours as unknown as DayHours[]) ?? tenant.content.hours} />
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <Toggle name="active" label="Visible on website" defaultChecked={b?.active ?? true} />
            <Toggle name="acceptingOrders" label="Accepting online orders" defaultChecked={b?.acceptingOrders ?? true} />
            <Field label="Sort order"><input name="sort" type="number" defaultValue={b?.sort ?? total} className={inputCls} /></Field>
          </Card>
          <SubmitButton className="w-full py-3">{b ? "Save branch" : "Create branch"}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
