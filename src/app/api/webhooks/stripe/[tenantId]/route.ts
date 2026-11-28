import { NextResponse } from "next/server";
import Stripe from "stripe";
import { settleRef } from "@/lib/payments";
import { getSecrets } from "@/lib/secrets";

export const dynamic = "force-dynamic";

/** Configure in Stripe: https://<domain>/api/webhooks/stripe/<tenantId> → checkout.session.completed, checkout.session.async_payment_succeeded */
export async function POST(req: Request, { params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const secrets = await getSecrets(tenantId);
  const key = secrets.stripe?.secretKey;
  const whsec = secrets.stripe?.webhookSecret;
  if (!key || !whsec) return NextResponse.json({ error: "not_configured" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = new Stripe(key).webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", whsec);
  } catch {
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await settleRef(tenantId, (event.data.object as Stripe.Checkout.Session).id, "stripe");
  }
  return NextResponse.json({ received: true });
}
