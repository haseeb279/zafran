import { db } from "./db";

/**
 * "Goes well with": items most often ordered together with what's in the cart (last 90 days),
 * scored by lift so universally popular items don't dominate. Falls back to bestsellers.
 */
export async function recommendFor(tenantId: string, cartItemIds: string[], take = 4): Promise<string[]> {
  const since = new Date(Date.now() - 90 * 864e5);
  const rows = await db.orderItem.findMany({
    where: { itemId: { not: null }, order: { tenantId, createdAt: { gte: since }, status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } } },
    select: { orderId: true, itemId: true },
    take: 20000,
    orderBy: { order: { createdAt: "desc" } },
  });

  const baskets = new Map<string, Set<string>>();
  for (const r of rows) {
    if (!baskets.has(r.orderId)) baskets.set(r.orderId, new Set());
    baskets.get(r.orderId)!.add(r.itemId!);
  }
  const total = baskets.size || 1;
  const freq = new Map<string, number>();
  baskets.forEach((b) => b.forEach((id) => freq.set(id, (freq.get(id) ?? 0) + 1)));

  const inCart = new Set(cartItemIds);
  const score = new Map<string, number>();
  for (const b of baskets.values()) {
    const anchors = [...b].filter((id) => inCart.has(id));
    if (!anchors.length) continue;
    for (const id of b) {
      if (inCart.has(id)) continue;
      score.set(id, (score.get(id) ?? 0) + anchors.length);
    }
  }
  const ranked = [...score.entries()]
    .filter(([, co]) => co >= 2)
    .map(([id, co]) => [id, co / Math.sqrt((freq.get(id) ?? 1) / total)] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  if (ranked.length < take) {
    const popular = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    for (const id of popular) if (!inCart.has(id) && !ranked.includes(id)) ranked.push(id);
  }
  return ranked.slice(0, take * 2); // extra so the caller can drop unavailable ones
}
