import { NextResponse, after } from "next/server";
import { CheckoutError, checkoutSchema, createOrder } from "@/lib/checkout";
import { notifyOrderPlaced } from "@/lib/notify";
import { startOrderPayment } from "@/lib/payments";
import { getBaseUrl, getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const tenant = await getTenant();
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", issues: parsed.error.flatten() }, { status: 400 });

  try {
    const { order, online } = await createOrder(tenant, parsed.data);
    if (!online) {
      after(() => notifyOrderPlaced(order.id));
      return NextResponse.json({ orderId: order.id, redirect: `/${order.locale}/order/${order.id}` });
    }
    const url = await startOrderPayment(order, tenant, await getBaseUrl());
    return NextResponse.json({ orderId: order.id, redirect: url });
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.code }, { status: 422 });
    console.error("[checkout]", e);
    return NextResponse.json({ error: "payment" }, { status: 502 });
  }
}
