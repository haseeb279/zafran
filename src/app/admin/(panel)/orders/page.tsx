import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { Badge, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { tr } from "@/lib/i18n";
import type { L } from "@/lib/types";
import { updateOrderStatusAction } from "../../actions";

const TABS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "active", label: "Active", statuses: ["RECEIVED", "PREPARING", "READY", "OUT_FOR_DELIVERY"] },
  { key: "completed", label: "Completed", statuses: ["COMPLETED"] },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
  { key: "unpaid", label: "Awaiting payment", statuses: ["PENDING_PAYMENT"] },
];

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  RECEIVED: { to: "PREPARING", label: "Start preparing" },
  PREPARING: { to: "READY", label: "Mark ready" },
};

export default async function Orders({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tenant, user } = await requireAdmin();
  const { tab = "active" } = await searchParams;
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const orders = await db.order.findMany({
    where: { tenantId: tenant.id, status: { in: current.statuses }, ...(user.branchId ? { branchId: user.branchId } : {}) },
    include: { items: true, branch: true },
    orderBy: { createdAt: current.key === "active" ? "asc" : "desc" },
    take: 100,
  });
  const fmt = (v: number) => formatMoney(v, tenant.currency);
  const time = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: tenant.timezone, hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" }).format(d);

  return (
    <>
      <AutoRefresh latest={orders.at(-1)?.id} />
      <PageHeader title="Orders" subtitle="Live board — refreshes automatically and chimes on new orders." />
      <div className="mb-6 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/orders?tab=${t.key}`} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${t.key === current.key ? "bg-stone-900 text-white" : "bg-white text-stone-600 hover:bg-stone-50"}`}>
            {t.label}
          </Link>
        ))}
      </div>
      {orders.length === 0 && <p className="rounded-2xl border border-dashed border-stone-300 p-12 text-center text-stone-500">Nothing here right now.</p>}
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {orders.map((o) => {
          const next = o.status === "READY" ? (o.mode === "DELIVERY" ? { to: "OUT_FOR_DELIVERY" as const, label: "Send out" } : { to: "COMPLETED" as const, label: "Complete" }) : o.status === "OUT_FOR_DELIVERY" ? { to: "COMPLETED" as const, label: "Delivered" } : NEXT[o.status];
          return (
            <article key={o.id} className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5">
              <header className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-2xl">#{o.number}{o.tableLabel && <span className="ms-2 rounded-lg bg-amber-100 px-2 py-0.5 text-base text-amber-900">Table {o.tableLabel}</span>}</p>
                  <p className="text-xs text-stone-500">{time(o.createdAt)}{o.branch && ` · ${tr(o.branch.name as L, "en")}`}</p>
                </div>
                <div className="flex flex-wrap justify-end gap-1.5">
                  <Badge tone="blue">{o.mode.replace("_", " ").toLowerCase()}</Badge>
                  <Badge tone={o.paymentStatus === "PAID" ? "green" : "amber"}>{o.paymentMethod === "CASH" ? "cash" : o.paymentMethod === "TAB" ? "table bill" : o.paymentStatus.toLowerCase()}</Badge>
                  {o.promoCode && <Badge tone="stone">{o.promoCode}</Badge>}
                </div>
              </header>
              <div className="mt-3 text-sm">
                <p className="font-medium">{o.customerName}</p>
                <a href={`tel:${o.phone}`} className="text-stone-600 hover:underline" dir="ltr">{o.phone}</a>
                {o.address && <p className="mt-1 text-stone-600">{o.address}</p>}
              </div>
              <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
                {o.items.map((i) => (
                  <li key={i.id}>
                    <span className="font-semibold">{i.quantity}×</span> {i.name}
                    {i.spice && i.spice !== "normal" && <span className={`ms-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${i.spice === "spicy" ? "bg-red-100 text-red-700" : "bg-sky-100 text-sky-700"}`}>{i.spice}</span>}
                    {(i.options as { name: string }[]).length > 0 && <span className="block ps-6 text-xs text-stone-500">{(i.options as { name: string }[]).map((x) => x.name).join(", ")}</span>}
                    {i.note && <span className="block ps-6 text-xs font-medium text-amber-800">➜ {i.note}</span>}
                  </li>
                ))}
              </ul>
              {o.notes && <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">“{o.notes}”</p>}
              <footer className="mt-auto flex items-center justify-between gap-2 pt-5">
                <span className="font-semibold tabular-nums">{fmt(o.total)}{o.discount > 0 && <span className="ms-1 text-xs font-normal text-emerald-700">(−{fmt(o.discount)})</span>}</span>
                <div className="flex gap-2">
                  {!["COMPLETED", "CANCELLED"].includes(o.status) && (
                    <form action={updateOrderStatusAction}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="status" value="CANCELLED" />
                      <button className="rounded-lg px-3 py-2 text-xs text-stone-500 hover:bg-red-50 hover:text-red-600">Cancel</button>
                    </form>
                  )}
                  {next && (
                    <form action={updateOrderStatusAction}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="status" value={next.to} />
                      <button className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800">{next.label} →</button>
                    </form>
                  )}
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    </>
  );
}
