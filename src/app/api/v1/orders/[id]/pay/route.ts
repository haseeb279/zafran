import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { startOrderPayment } from "@/lib/payments";
import { getBaseUrl, getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Re-opens payment for an online order whose first attempt was cancelled or failed. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = await getTenant();
  const order = await db.order.findFirst({ where: { id, tenantId: tenant.id } });
  if (!order || order.paymentMethod !== "ONLINE" || order.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ error: "not_payable" }, { status: 409 });
  }
  try {
    return NextResponse.json({ url: await startOrderPayment(order, tenant, await getBaseUrl()) });
  } catch {
    return NextResponse.json({ error: "payment" }, { status: 503 });
  }
}
