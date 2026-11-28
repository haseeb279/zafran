import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderTracker } from "@/components/store/OrderTracker";
import { db } from "@/lib/db";
import { toOrderView } from "@/lib/orders";
import { syncOrderPayment } from "@/lib/payments";
import { getTenant } from "@/lib/tenant";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const tenant = await getTenant();
  let order = await db.order.findFirst({ where: { id, tenantId: tenant.id }, include: { items: true } });
  if (!order) notFound();
  // Returning from the gateway: confirm with the provider right away rather than waiting for the webhook.
  if (order.status === "PENDING_PAYMENT") {
    await syncOrderPayment(order.id, tenant);
    order = (await db.order.findUnique({ where: { id }, include: { items: true } }))!;
  }
  return (
    <div className="container-x pt-40">
      <OrderTracker initial={toOrderView(order)} cancelled={Boolean(sp.cancelled)} />
    </div>
  );
}
