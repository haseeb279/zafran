import Link from "next/link";
import { Badge, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { startOfTodayInTz } from "@/lib/hours";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { L } from "@/lib/types";

export default async function BranchesAdmin() {
  const { tenant } = await requireAdmin(["OWNER"]);
  const today = startOfTodayInTz(tenant.timezone);
  const branches = await db.branch.findMany({
    where: { tenantId: tenant.id },
    orderBy: { sort: "asc" },
    include: { _count: { select: { tables: true, staff: true } } },
  });
  const sales = await db.order.groupBy({
    by: ["branchId"],
    where: { tenantId: tenant.id, createdAt: { gte: today }, status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } },
    _sum: { total: true },
    _count: true,
  });
  const byBranch = new Map(sales.map((s) => [s.branchId, s]));
  return (
    <>
      <PageHeader
        title="Branches"
        subtitle="Each location has its own address, hours, tables, staff, kitchen screen, sold-out list and sales report."
        actions={<Link href="/admin/branches/new" className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">+ New branch</Link>}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {branches.map((b) => {
          const s = byBranch.get(b.id);
          return (
            <Link key={b.id} href={`/admin/branches/${b.id}`} className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-amber-500">
              <div className="flex items-start justify-between">
                <p className="font-serif text-2xl">{tr(b.name as L, "en")}</p>
                {!b.active ? <Badge tone="red">hidden</Badge> : !b.acceptingOrders ? <Badge tone="amber">orders paused</Badge> : <Badge tone="green">live</Badge>}
              </div>
              <p className="mt-2 text-sm text-stone-500">{tr(b.address as L, "en") || "No address yet"}</p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs text-stone-500">
                <div><p className="font-serif text-lg text-stone-900">{formatMoney(s?._sum.total ?? 0, tenant.currency)}</p>today</div>
                <div><p className="font-serif text-lg text-stone-900">{b._count.tables}</p>tables</div>
                <div><p className="font-serif text-lg text-stone-900">{b._count.staff}</p>staff</div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
