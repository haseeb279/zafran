import type { Mode, Settings } from "./types";

/** Shared by the browser (display) and the server (authoritative). Discounts apply before tax. */
export function computeTotals(subtotal: number, s: Settings, mode: Mode, adj: { discount?: number; freeDelivery?: boolean } = {}) {
  const discount = Math.min(subtotal, Math.max(0, adj.discount ?? 0));
  const net = subtotal - discount;
  const freeDelivery = adj.freeDelivery || (s.freeDeliveryOver != null && s.freeDeliveryOver > 0 && subtotal >= s.freeDeliveryOver);
  const deliveryFee = mode === "delivery" && !freeDelivery ? s.deliveryFee : 0;
  const rate = (s.taxRate || 0) / 100;
  let tax = 0;
  let total = net + deliveryFee;
  if (rate > 0) {
    if (s.taxInclusive) tax = Math.round(net - net / (1 + rate));
    else {
      tax = Math.round(net * rate);
      total += tax;
    }
  }
  return { subtotal, discount, deliveryFee, tax, total };
}
