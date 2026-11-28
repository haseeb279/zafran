/**
 * Notifications — WhatsApp Cloud API + a generic signed webhook (Zapier / Make / n8n / your server).
 * Everything is optional: with nothing connected, events are simply logged and ordering is unaffected.
 *
 * WhatsApp needs pre-approved templates for business-initiated messages. Create these in Meta Business Manager:
 *   new_order_alert      body: "New order #{{1}} · {{2}} · {{3}} · {{4}}"   (number, mode/table, total, customer)
 *   order_status_update  body: "{{1}}: your order #{{2}} is now {{3}}."     (restaurant, number, status)
 *   login_code           body: "{{1}} is your {{2}} verification code."     (code, restaurant)   ← loyalty OTP
 */
import { createHmac } from "node:crypto";
import { db } from "./db";
import { formatMoney } from "./money";
import { getSecrets } from "./secrets";
import { hydrateTenant, type PaymentSecrets, type TenantView } from "./types";

const GRAPH = "https://graph.facebook.com/v21.0";
const STATUS_TEXT: Record<string, string> = {
  RECEIVED: "received",
  PREPARING: "being prepared",
  READY: "ready",
  OUT_FOR_DELIVERY: "out for delivery",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const toE164 = (phone: string, cc: string) => {
  const d = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+") || d.startsWith(cc)) return d;
  return cc + d.replace(/^0+/, "");
};

async function sendWhatsAppTemplate(s: PaymentSecrets, to: string, template: string, lang: string, params: string[]) {
  const wa = s.whatsapp;
  if (!wa?.accessToken || !wa.phoneNumberId) return false;
  const res = await fetch(`${GRAPH}/${wa.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${wa.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name: template, language: { code: lang }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] },
    }),
  });
  if (!res.ok) console.error("[notify:whatsapp]", res.status, await res.text().catch(() => ""));
  return res.ok;
}

async function sendWebhook(s: PaymentSecrets, event: string, payload: unknown) {
  const url = s.webhook?.url;
  if (!url) return false;
  const body = JSON.stringify({ event, at: new Date().toISOString(), data: payload });
  const sig = s.webhook?.signingSecret ? createHmac("sha256", s.webhook.signingSecret).update(body).digest("hex") : undefined;
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(sig ? { "X-Zafran-Signature": sig } : {}) }, body }).catch(() => null);
  return Boolean(res?.ok);
}

async function load(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { tenant: true, items: true, branch: true } });
  if (!o) return null;
  return { o, tenant: hydrateTenant(o.tenant), secrets: await getSecrets(o.tenantId) };
}

/** Fired once an order is real: cash/tab orders immediately, online orders when payment is confirmed. */
export async function notifyOrderPlaced(orderId: string) {
  try {
    const ctx = await load(orderId);
    if (!ctx) return;
    const { o, tenant, secrets } = ctx;
    const n = tenant.settings.notify;
    const where = o.tableLabel ? `Table ${o.tableLabel}` : o.mode.replace("_", "-").toLowerCase();
    const total = formatMoney(o.total, o.currency);
    if (n.whatsappEnabled) {
      await Promise.all(
        n.staffNumbers.map((num) =>
          sendWhatsAppTemplate(secrets, toE164(num, tenant.settings.countryCode), n.newOrderTemplate, n.templateLanguage, [String(o.number), where, total, o.customerName]),
        ),
      );
    }
    await sendWebhook(secrets, "order.created", {
      id: o.id,
      number: o.number,
      branch: o.branch?.slug ?? null,
      mode: o.mode,
      table: o.tableLabel,
      total: o.total,
      currency: o.currency,
      customer: { name: o.customerName, phone: o.phone, email: o.email },
      items: o.items.map((i) => ({ name: i.name, qty: i.quantity, spice: i.spice, note: i.note })),
    });
  } catch (e) {
    console.error("[notify] order placed", e);
  }
}

export async function notifyStatusChanged(orderId: string) {
  try {
    const ctx = await load(orderId);
    if (!ctx) return;
    const { o, tenant, secrets } = ctx;
    const n = tenant.settings.notify;
    // Dine-in guests are at the table; don't message them for every step.
    if (n.whatsappEnabled && n.notifyCustomers && !o.tableLabel && STATUS_TEXT[o.status]) {
      await sendWhatsAppTemplate(secrets, toE164(o.phone, tenant.settings.countryCode), n.statusTemplate, n.templateLanguage, [tenant.name, String(o.number), STATUS_TEXT[o.status]]);
    }
    await sendWebhook(secrets, "order.status", { id: o.id, number: o.number, status: o.status });
  } catch (e) {
    console.error("[notify] status", e);
  }
}

export async function notifyTableEvent(tenantId: string, event: "waiter" | "bill", table: string) {
  try {
    await sendWebhook(await getSecrets(tenantId), `table.${event}`, { table });
  } catch {}
}

/** Sends a one-time code (loyalty redemption). Returns false when no channel can deliver it. */
export async function sendOtp(tenant: TenantView, phone: string, code: string) {
  const secrets = await getSecrets(tenant.id);
  const n = tenant.settings.notify;
  if (n.whatsappEnabled) {
    return sendWhatsAppTemplate(secrets, toE164(phone, tenant.settings.countryCode), "login_code", n.templateLanguage, [code, tenant.name]);
  }
  return false;
}

export async function canSendOtp(tenant: TenantView) {
  if (!tenant.settings.notify.whatsappEnabled) return false;
  const s = await getSecrets(tenant.id);
  return Boolean(s.whatsapp?.accessToken && s.whatsapp.phoneNumberId);
}

export async function sendTestMessage(tenant: TenantView, to: string) {
  const s = await getSecrets(tenant.id);
  const n = tenant.settings.notify;
  const wa = n.whatsappEnabled ? await sendWhatsAppTemplate(s, toE164(to, tenant.settings.countryCode), n.newOrderTemplate, n.templateLanguage, ["TEST", "test", "0", "Zafran"]) : false;
  const hook = await sendWebhook(s, "test", { message: "Hello from Zafran" });
  return { whatsapp: wa, webhook: hook };
}
