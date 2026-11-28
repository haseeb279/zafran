import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toOrderView } from "@/lib/orders";
import { syncOrderPayment } from "@/lib/payments";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = await getTenant();
  const existing = await db.order.findFirst({ where: { id, tenantId: tenant.id }, select: { status: true } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (existing.status === "PENDING_PAYMENT") await syncOrderPayment(id, tenant);
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  return NextResponse.json(toOrderView(order!), { headers: { "Cache-Control": "no-store" } });
}
