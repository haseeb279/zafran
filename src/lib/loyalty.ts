import { createHash, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { fractionDigits } from "./money";
import type { TenantView } from "./types";

/** Phones are stored as digits only so "+974 5555 1234" and "55551234" match. */
export function normPhone(phone: string, cc: string) {
  const d = phone.replace(/\D/g, "");
  return d.startsWith(cc) ? d : cc + d.replace(/^0+/, "");
}

export function pointsFor(amountMinor: number, tenant: TenantView) {
  const l = tenant.settings.loyalty;
  if (!l.enabled) return 0;
  return Math.floor((amountMinor / 10 ** fractionDigits(tenant.currency)) * l.pointsPerUnit);
}

/** How many points this guest may spend on this subtotal, and what they're worth. */
export function redeemable(balance: number, subtotal: number, tenant: TenantView) {
  const l = tenant.settings.loyalty;
  if (!l.enabled || balance < l.minRedeem || l.pointValue <= 0) return { points: 0, value: 0 };
  const cap = Math.floor((subtotal * l.maxRedeemPercent) / 100);
  const points = Math.min(balance, Math.floor(cap / l.pointValue));
  return { points, value: points * l.pointValue };
}

const hash = (code: string, id: string) => createHash("sha256").update(`${id}:${code}`).digest("hex");

export async function issueOtp(customerId: string) {
  const code = String(randomInt(100000, 1000000));
  await db.customer.update({ where: { id: customerId }, data: { otpHash: hash(code, customerId), otpExpires: new Date(Date.now() + 10 * 60_000), otpTries: 0 } });
  return code;
}

/** Checks a code without consuming it (to show the balance before checkout). */
export async function peekOtp(customerId: string, code: string) {
  const c = await db.customer.findUnique({ where: { id: customerId } });
  if (!c?.otpHash || !c.otpExpires || c.otpExpires < new Date() || c.otpTries >= 5) return false;
  const ok = c.otpHash === hash(code.trim(), customerId);
  if (!ok) await db.customer.update({ where: { id: customerId }, data: { otpTries: { increment: 1 } } });
  return ok;
}

export async function verifyOtp(customerId: string, code: string) {
  const c = await db.customer.findUnique({ where: { id: customerId } });
  if (!c?.otpHash || !c.otpExpires || c.otpExpires < new Date() || c.otpTries >= 5) return false;
  const ok = c.otpHash === hash(code.trim(), customerId);
  await db.customer.update({ where: { id: customerId }, data: ok ? { otpHash: null, otpExpires: null, otpTries: 0 } : { otpTries: { increment: 1 } } });
  return ok;
}

/** Awards points once, when an order is completed. Idempotent via pointsEarned. */
export async function awardPoints(orderId: string, tenant: TenantView, tx: Prisma.TransactionClient = db) {
  const o = await tx.order.findUnique({ where: { id: orderId } });
  if (!o || !o.customerId || o.pointsEarned > 0 || o.status !== "COMPLETED") return;
  const pts = pointsFor(o.total, tenant);
  if (pts <= 0) return;
  await tx.order.update({ where: { id: o.id }, data: { pointsEarned: pts } });
  await tx.customer.update({ where: { id: o.customerId }, data: { points: { increment: pts } } });
}
