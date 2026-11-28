import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney, fromMinor } from "@/lib/money";
import type { Promo } from "@prisma/client";
import { deletePromoAction, savePromoAction } from "../../actions";

const toLocalInput = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default async function Promotions() {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const promos = await db.promo.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: "desc" } });
  const revenue = await db.order.groupBy({
    by: ["promoCode"],
    where: { tenantId: tenant.id, promoCode: { not: null }, status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } },
    _sum: { total: true, discount: true },
  });
  const perf = new Map(revenue.map((r) => [r.promoCode, r._sum]));
  const money = (v: number) => formatMoney(v, tenant.currency);
  const describe = (p: Promo) =>
    p.type === "PERCENT" ? `${p.value}% off${p.maxDiscount ? ` (max ${money(p.maxDiscount)})` : ""}` : p.type === "FIXED" ? `${money(p.value)} off` : "Free delivery";
  const now = new Date();

  return (
    <>
      <PageHeader title="Promotions" subtitle="Codes guests enter at checkout. Discounts are applied before tax and validated on the server." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {promos.length === 0 && <p className="rounded-2xl border border-dashed border-stone-300 p-12 text-center text-stone-500">No promotions yet. Try RAMADAN20 or WELCOME10.</p>}
          {promos.map((p) => {
            const live = p.active && (!p.startsAt || p.startsAt <= now) && (!p.endsAt || p.endsAt >= now) && (p.maxUses == null || p.usedCount < p.maxUses);
            const s = perf.get(p.code);
            return (
              <details key={p.id} className="group rounded-2xl border border-stone-200 bg-white">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-stone-900 px-3 py-1.5 font-mono text-sm font-semibold tracking-wider text-amber-300">{p.code}</span>
                    <span className="text-sm">{describe(p)}</span>
                    {live ? <Badge tone="green">live</Badge> : <Badge>inactive</Badge>}
                  </div>
                  <div className="text-end text-xs text-stone-500">
                    <p><b className="text-stone-800">{p.usedCount}</b>{p.maxUses ? ` / ${p.maxUses}` : ""} uses</p>
                    {s && <p>{money(s.total ?? 0)} sales · {money(s.discount ?? 0)} given</p>}
                  </div>
                </summary>
                <div className="border-t border-stone-100 p-5">
                  <PromoForm p={p} currency={tenant.currency} />
                  <form action={deletePromoAction} className="mt-3">
                    <input type="hidden" name="id" value={p.id} />
                    <button className="text-xs text-red-600 hover:underline">Delete code</button>
                  </form>
                </div>
              </details>
            );
          })}
        </div>
        <Card title="New promo code">
          <PromoForm currency={tenant.currency} />
        </Card>
      </div>
    </>
  );
}

function PromoForm({ p, currency }: { p?: Promo; currency: string }) {
  return (
    <ActionForm action={savePromoAction} className="space-y-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code"><input name="code" required defaultValue={p?.code} className={`${inputCls} font-mono uppercase`} placeholder="RAMADAN20" /></Field>
        <Field label="Type">
          <select name="type" defaultValue={p?.type ?? "PERCENT"} className={inputCls}>
            <option value="PERCENT">% off</option>
            <option value="FIXED">Fixed amount off</option>
            <option value="FREE_DELIVERY">Free delivery</option>
          </select>
        </Field>
        <Field label="Value" hint={`% or ${currency}`}><input name="value" type="number" step="any" defaultValue={p ? (p.type === "FIXED" ? fromMinor(p.value, currency) : p.value) : ""} className={inputCls} /></Field>
        <Field label="Max discount" hint="% codes only"><input name="maxDiscount" type="number" step="any" defaultValue={fromMinor(p?.maxDiscount, currency)} className={inputCls} /></Field>
        <Field label="Minimum order"><input name="minOrder" type="number" step="any" defaultValue={fromMinor(p?.minOrder ?? 0, currency)} className={inputCls} /></Field>
        <Field label="Total uses" hint="Blank = unlimited"><input name="maxUses" type="number" min={1} defaultValue={p?.maxUses ?? ""} className={inputCls} /></Field>
        <Field label="Uses per guest" hint="By phone number"><input name="perCustomer" type="number" min={1} defaultValue={p?.perCustomer ?? ""} className={inputCls} /></Field>
        <div />
        <Field label="Starts"><input name="startsAt" type="datetime-local" defaultValue={toLocalInput(p?.startsAt ?? null)} className={inputCls} /></Field>
        <Field label="Ends"><input name="endsAt" type="datetime-local" defaultValue={toLocalInput(p?.endsAt ?? null)} className={inputCls} /></Field>
      </div>
      <Field label="Internal note"><input name="description" defaultValue={p?.description ?? ""} className={inputCls} /></Field>
      <Toggle name="active" label="Active" defaultChecked={p?.active ?? true} />
      <SubmitButton>{p ? "Save" : "Create code"}</SubmitButton>
    </ActionForm>
  );
}
