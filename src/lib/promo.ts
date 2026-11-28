import type { Promo } from "@prisma/client";
import { db } from "./db";

export type PromoError = "promo_invalid" | "promo_expired" | "promo_min" | "promo_used";

export interface PromoResult {
  promo: Promo;
  discount: number; // minor units, off the subtotal
  freeDelivery: boolean;
}

/** Validates a code for this tenant, subtotal and (optionally) customer phone. */
export async function evaluatePromo(tenantId: string, code: string, subtotal: number, phone?: string): Promise<PromoResult | { error: PromoError; minOrder?: number }> {
  const promo = await db.promo.findUnique({ where: { tenantId_code: { tenantId, code: code.trim().toUpperCase() } } });
  if (!promo || !promo.active) return { error: "promo_invalid" };
  const now = new Date();
  if ((promo.startsAt && now < promo.startsAt) || (promo.endsAt && now > promo.endsAt)) return { error: "promo_expired" };
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) return { error: "promo_used" };
  if (subtotal < promo.minOrder) return { error: "promo_min", minOrder: promo.minOrder };
  if (promo.perCustomer != null && phone) {
    const used = await db.order.count({ where: { tenantId, promoCode: promo.code, phone, status: { not: "CANCELLED" } } });
    if (used >= promo.perCustomer) return { error: "promo_used" };
  }
  let discount = 0;
  if (promo.type === "PERCENT") discount = Math.round((subtotal * Math.min(100, promo.value)) / 100);
  if (promo.type === "FIXED") discount = promo.value;
  if (promo.maxDiscount != null) discount = Math.min(discount, promo.maxDiscount);
  return { promo, discount: Math.min(discount, subtotal), freeDelivery: promo.type === "FREE_DELIVERY" };
}
