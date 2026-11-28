import type { Order, SessionPayment } from "@prisma/client";
import { db } from "../db";
import { getSecrets } from "../secrets";
import type { PaymentSecrets, TenantView } from "../types";
import { stripeProvider } from "./stripe";
import { tapProvider } from "./tap";
import { notifyOrderPlaced } from "../notify";

export type RemoteStatus = "paid" | "pending" | "failed";

export interface ChargeArgs {
  tenant: TenantView;
  secrets: PaymentSecrets;
  amount: number; // minor units
  currency: string;
  reference: string;
  description: string;
  customer: { name: string; email?: string | null; phone?: string | null };
  returnUrl: string;
  cancelUrl: string;
  webhookUrl: string;
  metadata: Record<string, string>;
}

/**
 * Add a gateway (MyFatoorah, Checkout.com, Razorpay, Safepay…) by implementing
 * this interface and registering it in PROVIDERS. Nothing else changes.
 */
export interface PaymentProvider {
  id: string;
  label: string;
  isConfigured(secrets: PaymentSecrets): boolean;
  createCharge(args: ChargeArgs): Promise<{ url: string; ref: string }>;
  retrieveStatus(ref: string, secrets: PaymentSecrets): Promise<RemoteStatus>;
}

export const PROVIDERS: Record<string, PaymentProvider> = {
  stripe: stripeProvider,
  tap: tapProvider,
};

export { getSecrets, patchSecrets } from "../secrets";

export async function getActiveProvider(tenant: TenantView) {
  const provider = PROVIDERS[tenant.paymentProvider];
  if (!provider) return null;
  const secrets = await getSecrets(tenant.id);
  return provider.isConfigured(secrets) ? { provider, secrets } : null;
}

/* ---------- starting payments ---------- */

export async function startOrderPayment(order: Order, tenant: TenantView, baseUrl: string) {
  const active = await getActiveProvider(tenant);
  if (!active) throw new Error("no_provider");
  const back = `${baseUrl}/${order.locale}/order/${order.id}`;
  const { url, ref } = await active.provider.createCharge({
    tenant,
    secrets: active.secrets,
    amount: order.total,
    currency: order.currency,
    reference: order.id,
    description: `${tenant.name} — Order #${order.number}`,
    customer: { name: order.customerName, email: order.email, phone: order.phone },
    returnUrl: `${back}?paid=1`,
    cancelUrl: `${back}?cancelled=1`,
    webhookUrl: `${baseUrl}/api/webhooks/${active.provider.id}/${tenant.id}`,
    metadata: { orderId: order.id, tenantId: tenant.id },
  });
  await db.order.update({ where: { id: order.id }, data: { paymentRef: ref, paymentProvider: active.provider.id, paymentStatus: "UNPAID" } });
  return url;
}

export async function startSessionPayment(
  sp: SessionPayment,
  tenant: TenantView,
  baseUrl: string,
  backPath: string,
  customer: { name: string; email?: string | null; phone?: string | null },
) {
  const active = await getActiveProvider(tenant);
  if (!active) throw new Error("no_provider");
  const back = `${baseUrl}${backPath}`;
  const { url, ref } = await active.provider.createCharge({
    tenant,
    secrets: active.secrets,
    amount: sp.amount,
    currency: tenant.currency,
    reference: sp.id,
    description: `${tenant.name} — Table bill`,
    customer,
    returnUrl: `${back}?paid=${sp.id}`,
    cancelUrl: `${back}?cancelled=1`,
    webhookUrl: `${baseUrl}/api/webhooks/${active.provider.id}/${tenant.id}`,
    metadata: { sessionPaymentId: sp.id, tenantId: tenant.id },
  });
  await db.sessionPayment.update({ where: { id: sp.id }, data: { ref, provider: active.provider.id } });
  return url;
}

/* ---------- settling ---------- */

export async function markPaid(orderId: string) {
  const res = await db.order.updateMany({
    where: { id: orderId, paymentStatus: { not: "PAID" } },
    data: { paymentStatus: "PAID", status: "RECEIVED" },
  });
  if (res.count) await notifyOrderPlaced(orderId);
}

/**
 * Re-checks the gateway (the source of truth) for a payment reference — order or
 * table-bill share — and settles it idempotently. Used by webhooks and return pages.
 */
export async function settleRef(tenantId: string, ref: string, providerId: string) {
  const provider = PROVIDERS[providerId];
  if (!provider) return;
  const secrets = await getSecrets(tenantId);
  const status = await provider.retrieveStatus(ref, secrets).catch(() => "pending" as const);

  const order = await db.order.findFirst({ where: { tenantId, paymentRef: ref } });
  if (order) {
    if (status === "paid") await markPaid(order.id);
    if (status === "failed" && order.paymentStatus !== "PAID") await db.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED" } });
    return;
  }
  const sp = await db.sessionPayment.findFirst({ where: { ref, session: { tenantId } } });
  if (sp && sp.status !== "PAID") {
    if (status === "paid") await db.sessionPayment.update({ where: { id: sp.id }, data: { status: "PAID" } });
    if (status === "failed") await db.sessionPayment.update({ where: { id: sp.id }, data: { status: "FAILED" } });
  }
}

export async function syncOrderPayment(orderId: string, tenant: TenantView) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (order?.tenantId === tenant.id && order.paymentRef && order.paymentProvider && order.paymentStatus !== "PAID") {
    await settleRef(tenant.id, order.paymentRef, order.paymentProvider);
  }
}
