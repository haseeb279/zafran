import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { startOfTodayInTz } from "@/lib/hours";
import { formatMoney } from "@/lib/money";

export default async function Dashboard() {
  const { tenant } = await requireAdmin();
  const today = startOfTodayInTz(tenant.timezone);
  const d30 = new Date(Date.now() - 30 * 864e5);
  const live = { tenantId: tenant.id, status: { notIn: ["PENDING_PAYMENT", "CANCELLED"] as ("PENDING_PAYMENT" | "CANCELLED")[] } };

  const [todayAgg, monthAgg, active, recent, top, items] = await Promise.all([
    db.order.aggregate({ where: { ...live, createdAt: { gte: today } }, _sum: { total: true }, _count: true }),
    db.order.aggregate({ where: { ...live, createdAt: { gte: d30 } }, _sum: { total: true }, _count: true }),
    db.order.count({ where: { tenantId: tenant.id, status: { in: ["RECEIVED", "PREPARING", "READY", "OUT_FOR_DELIVERY"] } } }),
    db.order.findMany({ where: live, orderBy: { createdAt: "desc" }, take: 8 }),
    db.orderItem.groupBy({
      by: ["name"],
      where: { order: { ...live, createdAt: { gte: d30 } } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 6,
    }),
    db.menuItem.count({ where: { tenantId: tenant.id } }),
  ]);

  const money = (v: number | null | undefined) => formatMoney(v ?? 0, tenant.currency);
  const stats = [
    { label: "Revenue today", value: money(todayAgg._sum.total) },
    { label: "Orders today", value: todayAgg._count },
    { label: "Active now", value: active },
    { label: "Revenue · 30 days", value: money(monthAgg._sum.total) },
    { label: "Avg. ticket · 30 days", value: money(monthAgg._count ? Math.round((monthAgg._sum.total ?? 0) / monthAgg._count) : 0) },
    { label: "Dishes on menu", value: items },
  ];

  return (
    <>
      <AutoRefresh latest={recent[0]?.id} seconds={30} />
      <PageHeader
        title="Good to see you"
        subtitle={tenant.settings.acceptingOrders ? "Online ordering is live." : "Online ordering is paused — turn it on in Brand & ordering."}
        actions={<Link href="/admin/menu/new" className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">+ New dish</Link>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-medium text-stone-500">{s.label}</p>
            <p className="mt-2 font-serif text-2xl tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Latest orders">
          <div className="divide-y divide-stone-100">
            {recent.length === 0 && <p className="text-sm text-stone-500">No orders yet. Share your link and they&apos;ll appear here in real time.</p>}
            {recent.map((o) => (
              <Link key={o.id} href={`/admin/orders?focus=${o.id}`} className="flex items-center justify-between gap-4 py-3 text-sm hover:bg-stone-50">
                <span className="font-medium">#{o.number} · {o.customerName}</span>
                <span className="flex items-center gap-3">
                  <Badge tone={o.status === "COMPLETED" ? "green" : o.status === "RECEIVED" ? "amber" : "blue"}>{o.status.replace(/_/g, " ").toLowerCase()}</Badge>
                  <span className="tabular-nums">{money(o.total)}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>
        <Card title="Top dishes · 30 days">
          <ol className="space-y-3">
            {top.length === 0 && <p className="text-sm text-stone-500">Appears after your first orders.</p>}
            {top.map((t, i) => (
              <li key={t.name} className="flex items-center justify-between text-sm">
                <span><span className="me-2 text-stone-400">{i + 1}.</span>{t.name}</span>
                <span className="text-stone-500">{t._sum.quantity} sold · {money(t._sum.lineTotal)}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
