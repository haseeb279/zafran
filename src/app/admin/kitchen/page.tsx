import type { Metadata } from "next";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { KitchenBoard, type KdsOrder } from "@/components/admin/KitchenBoard";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import type { L } from "@/lib/types";

export const metadata: Metadata = { title: "Kitchen display" };

/** Full-screen kitchen display (KDS) for a wall-mounted tablet or TV. */
export default async function Kitchen({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const { tenant, user } = await requireAdmin();
  const { branch } = await searchParams;
  const branches = await db.branch.findMany({ where: { tenantId: tenant.id, active: true }, orderBy: { sort: "asc" } });
  const branchId = user.branchId ?? (branches.some((b) => b.id === branch) ? branch : undefined);
  const scope = { tenantId: tenant.id, ...(branchId ? { branchId } : {}) };

  const [orders, alerts] = await Promise.all([
    db.order.findMany({
      where: { ...scope, status: { in: ["RECEIVED", "PREPARING", "READY"] } },
      include: { items: true },
      orderBy: { createdAt: "asc" },
      take: 80,
    }),
    db.tableSession.findMany({
      where: { tenantId: tenant.id, status: "OPEN", OR: [{ waiterCalled: true }, { billRequested: true }], ...(branchId ? { table: { branchId } } : {}) },
      include: { table: true },
    }),
  ]);

  const data: KdsOrder[] = orders.map((o) => ({
    id: o.id,
    number: o.number,
    status: o.status,
    mode: o.mode,
    table: o.tableLabel,
    customer: o.customerName,
    notes: o.notes,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((i) => ({
      name: i.name,
      qty: i.quantity,
      spice: i.spice,
      note: i.note,
      options: (i.options as { name: string }[]).map((x) => x.name),
    })),
  }));

  return (
    <div className="min-h-dvh bg-stone-950 text-stone-100">
      <AutoRefresh latest={orders.filter((o) => o.status === "RECEIVED").at(-1)?.id} seconds={10} />
      <KitchenBoard
        orders={data}
        prepMinutes={tenant.settings.prepMinutes}
        alerts={alerts.map((a) => ({ id: a.id, table: a.table.label, waiter: a.waiterCalled, bill: a.billRequested }))}
        branches={user.branchId ? [] : branches.map((b) => ({ id: b.id, name: tr(b.name as L, "en") }))}
        branchId={branchId ?? null}
        title={tenant.name}
      />
    </div>
  );
}
