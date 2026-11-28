import Stripe from "stripe";
import type { PaymentProvider } from "./index";

const client = (key: string) => new Stripe(key);

export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Stripe",
  isConfigured: (s) => Boolean(s.stripe?.secretKey),

  async createCharge(a) {
    const session = await client(a.secrets.stripe!.secretKey!).checkout.sessions.create({
      mode: "payment",
      // A single line for the settled amount keeps tax, fees and discounts exactly as computed server-side.
      line_items: [{ quantity: 1, price_data: { currency: a.currency.toLowerCase(), unit_amount: a.amount, product_data: { name: a.description } } }],
      customer_email: a.customer.email ?? undefined,
      client_reference_id: a.reference,
      metadata: a.metadata,
      success_url: a.returnUrl,
      cancel_url: a.cancelUrl,
    });
    return { url: session.url!, ref: session.id };
  },

  async retrieveStatus(ref, secrets) {
    const session = await client(secrets.stripe!.secretKey!).checkout.sessions.retrieve(ref);
    if (session.payment_status === "paid") return "paid";
    if (session.status === "expired") return "failed";
    return "pending";
  },
};
