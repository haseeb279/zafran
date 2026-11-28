import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney, fractionDigits } from "@/lib/money";
import { canSendOtp } from "@/lib/notify";
import { adjustPointsAction, saveLoyaltyAction } from "../../actions";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { tenant, user } = await requireAdmin(["OWNER", "MANAGER"]);
  const { q = "", sort = "spent" } = await searchParams;
  const term = q.trim();
  const customers = await db.customer.findMany({
    where: { tenantId: tenant.id, ...(term ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { phone: { contains: term.replace(/\D/g, "") || term } }] } : {}) },
    orderBy: sort === "points" ? { points: "desc" } : sort === "recent" ? { lastOrderAt: "desc" } : sort === "orders" ? { orderCount: "desc" } : { totalSpent: "desc" },
    take: 100,
  });
  const [count, outstanding] = await Promise.all([
    db.customer.count({ where: { tenantId: tenant.id } }),
    db.customer.aggregate({ where: { tenantId: tenant.id }, _sum: { points: true } }),
  ]);
  const l = tenant.settings.loyalty;
  const money = (v: number) => formatMoney(v, tenant.currency);
  const otp = await canSendOtp(tenant);
  const liability = (outstanding._sum.points ?? 0) * l.pointValue;

  return (
    <>
      <PageHeader title="Customers & loyalty" subtitle={`${count.toLocaleString()} guests · ${(outstanding._sum.points ?? 0).toLocaleString()} points outstanding (worth ${money(liability)})`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <form className="flex flex-wrap gap-2">
            <input name="q" defaultValue={q} placeholder="Search name or phone" className={`${inputCls} max-w-xs`} />
            <select name="sort" defaultValue={sort} className={`${inputCls} !w-auto`}>
              <option value="spent">Top spenders</option>
              <option value="orders">Most orders</option>
              <option value="points">Most points</option>
              <option value="recent">Most recent</option>
            </select>
            <button className="rounded-xl bg-stone-900 px-4 text-sm text-white">Go</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-stone-500">
                <tr className="border-b border-stone-200">
                  {["Guest", "Orders", "Spent", "Last order", "Points", ""].map((h) => <th key={h} className="px-2 py-2 text-start font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-2 py-2.5"><p className="font-medium">{c.name}</p><p className="text-xs text-stone-500" dir="ltr">+{c.phone}</p></td>
                    <td className="px-2 py-2.5 tabular-nums">{c.orderCount}</td>
                    <td className="px-2 py-2.5 tabular-nums">{money(c.totalSpent)}</td>
                    <td className="px-2 py-2.5 text-stone-500">{c.lastOrderAt ? new Intl.DateTimeFormat("en-GB", { timeZone: tenant.timezone, day: "2-digit", month: "short" }).format(c.lastOrderAt) : "—"}</td>
                    <td className="px-2 py-2.5 font-semibold tabular-nums text-amber-700">{c.points}</td>
                    <td className="px-2 py-2.5">
                      {user.role !== "STAFF" && (
                        <ActionForm action={adjustPointsAction} className="flex gap-1">
                          <input type="hidden" name="id" value={c.id} />
                          <input name="delta" type="number" placeholder="±" className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-xs" />
                          <SubmitButton className="!px-2.5 !py-1 !text-xs">Adjust</SubmitButton>
                        </ActionForm>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {customers.length === 0 && <p className="py-8 text-center text-sm text-stone-500">No guests yet — they appear after their first order.</p>}
          </div>
        </Card>

        <Card title="Loyalty programme" description="Guests earn points on completed orders and redeem them at checkout.">
          <ActionForm action={saveLoyaltyAction} className="space-y-4">
            <Toggle name="enabled" label="Loyalty points enabled" defaultChecked={l.enabled} />
            <Field label={`Points earned per ${tenant.currency} 1`}><input name="pointsPerUnit" type="number" step="any" min={0} defaultValue={l.pointsPerUnit} className={inputCls} /></Field>
            <Field label="Value of 1 point" hint={`In the smallest unit of ${tenant.currency} — e.g. 5 = ${money(5)}`}><input name="pointValue" type="number" min={0} defaultValue={l.pointValue} className={inputCls} /></Field>
            <Field label="Minimum points to redeem"><input name="minRedeem" type="number" min={0} defaultValue={l.minRedeem} className={inputCls} /></Field>
            <Field label="Max % of an order payable with points"><input name="maxRedeemPercent" type="number" min={0} max={100} defaultValue={l.maxRedeemPercent} className={inputCls} /></Field>
            <p className="rounded-lg bg-stone-50 p-3 text-xs text-stone-600">
              Example: a {money(10000)} order earns <b>{Math.floor(100 * l.pointsPerUnit)}</b> points worth <b>{money(Math.floor(100 * l.pointsPerUnit) * l.pointValue)}</b> ≈{" "}
              {((l.pointsPerUnit * l.pointValue * 100) / 10 ** fractionDigits(tenant.currency)).toFixed(1)}% back.
            </p>
            {!otp && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Guests keep earning, but redeeming needs a one-time code sent by WhatsApp. Connect it under Notifications.</p>}
            <SubmitButton>Save loyalty settings</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
