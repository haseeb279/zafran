/**
 * Sales analytics — pure functions (no DB) so they're testable and reusable by the API.
 * Excludes cancelled and unpaid-online orders.
 */

export interface AOrder {
  createdAt: Date;
  total: number;
  discount: number;
  mode: string;
  status: string;
  rating: number | null;
  items: { itemId: string | null; name: string; quantity: number; lineTotal: number; rating: number | null }[];
}
export interface AMenuItem { id: string; name: string; category: string; price: number; costPrice: number | null; available: boolean }

export type MEClass = "star" | "plowhorse" | "puzzle" | "dog";

export interface ItemStat {
  id: string;
  name: string;
  category: string;
  qty: number;
  revenue: number;
  prevQty: number;
  growth: number | null; // fraction, null when no baseline
  avgRating: number | null;
  ratingCount: number;
  orders: number; // number of orders containing it
  margin: number | null; // per unit, minor units
  me: MEClass | null;
  available: boolean;
}

export interface Analytics {
  kpi: { revenue: number; orders: number; avgTicket: number; itemsSold: number; avgRating: number | null; discounts: number };
  prev: { revenue: number; orders: number; avgTicket: number; itemsSold: number };
  daily: { date: string; revenue: number; orders: number }[];
  heat: number[][]; // [weekday 0=Sun][hour]
  modes: { mode: string; orders: number; revenue: number }[];
  items: ItemStat[];
  me: { popularityThreshold: number; avgMargin: number } | null;
}

const counted = (o: AOrder) => o.status !== "CANCELLED" && o.status !== "PENDING_PAYMENT";

function tzParts(d: Date, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { ymd: `${p.year}-${p.month}-${p.day}`, day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), hour: Number(p.hour) % 24 };
}

function daysBetween(fromYmd: string, toYmd: string) {
  const out: string[] = [];
  const d = new Date(`${fromYmd}T00:00:00Z`);
  const end = new Date(`${toYmd}T00:00:00Z`);
  while (d <= end && out.length < 400) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export function computeAnalytics(
  orders: AOrder[],
  prevOrders: AOrder[],
  menu: AMenuItem[],
  opts: { tz: string; fromYmd: string; toYmd: string },
): Analytics {
  const cur = orders.filter(counted);
  const prv = prevOrders.filter(counted);
  const sum = (xs: AOrder[]) => xs.reduce((s, o) => s + o.total, 0);
  const itemsSold = (xs: AOrder[]) => xs.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0);
  const ratings = cur.map((o) => o.rating).filter((r): r is number => r != null);

  const dayIdx = new Map(daysBetween(opts.fromYmd, opts.toYmd).map((d) => [d, { date: d, revenue: 0, orders: 0 }]));
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  const modes = new Map<string, { mode: string; orders: number; revenue: number }>();

  const stat = new Map<string, ItemStat>();
  const ensure = (id: string, name: string, m?: AMenuItem): ItemStat => {
    let s = stat.get(id);
    if (!s) {
      s = {
        id, name: m?.name ?? name, category: m?.category ?? "—", qty: 0, revenue: 0, prevQty: 0, growth: null,
        avgRating: null, ratingCount: 0, orders: 0, margin: m?.costPrice != null ? m.price - m.costPrice : null, me: null, available: m?.available ?? false,
      };
      stat.set(id, s);
    }
    return s;
  };
  const menuById = new Map(menu.map((m) => [m.id, m]));
  menu.forEach((m) => ensure(m.id, m.name, m));
  const ratingSum = new Map<string, number>();

  for (const o of cur) {
    const t = tzParts(o.createdAt, opts.tz);
    const d = dayIdx.get(t.ymd);
    if (d) { d.revenue += o.total; d.orders += 1; }
    if (t.day >= 0) heat[t.day][t.hour] += 1;
    const m = modes.get(o.mode) ?? { mode: o.mode, orders: 0, revenue: 0 };
    m.orders += 1; m.revenue += o.total; modes.set(o.mode, m);
    const seen = new Set<string>();
    for (const i of o.items) {
      const key = i.itemId ?? `name:${i.name}`;
      const s = ensure(key, i.name, i.itemId ? menuById.get(i.itemId) : undefined);
      s.qty += i.quantity;
      s.revenue += i.lineTotal;
      if (!seen.has(key)) { s.orders += 1; seen.add(key); }
      if (i.rating != null) { s.ratingCount += 1; ratingSum.set(key, (ratingSum.get(key) ?? 0) + i.rating); }
    }
  }
  for (const o of prv) for (const i of o.items) {
    const s = stat.get(i.itemId ?? `name:${i.name}`);
    if (s) s.prevQty += i.quantity;
  }
  for (const s of stat.values()) {
    if (s.ratingCount) s.avgRating = (ratingSum.get(s.id) ?? 0) / s.ratingCount;
    s.growth = s.prevQty > 0 ? (s.qty - s.prevQty) / s.prevQty : null;
  }

  // Menu engineering (Kasavana & Smith): popularity vs 70% of an even share; margin vs weighted average.
  const costed = [...stat.values()].filter((s) => s.margin != null && menuById.has(s.id));
  let me: Analytics["me"] = null;
  const costedQty = costed.reduce((a, s) => a + s.qty, 0);
  if (costed.length >= 2 && costedQty > 0) {
    const popularityThreshold = (1 / costed.length) * 0.7;
    const avgMargin = costed.reduce((a, s) => a + s.margin! * s.qty, 0) / costedQty;
    for (const s of costed) {
      const popular = s.qty / costedQty >= popularityThreshold;
      const profitable = s.margin! >= avgMargin;
      s.me = popular && profitable ? "star" : popular ? "plowhorse" : profitable ? "puzzle" : "dog";
    }
    me = { popularityThreshold, avgMargin };
  }

  return {
    kpi: {
      revenue: sum(cur),
      orders: cur.length,
      avgTicket: cur.length ? Math.round(sum(cur) / cur.length) : 0,
      itemsSold: itemsSold(cur),
      avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
      discounts: cur.reduce((s, o) => s + o.discount, 0),
    },
    prev: { revenue: sum(prv), orders: prv.length, avgTicket: prv.length ? Math.round(sum(prv) / prv.length) : 0, itemsSold: itemsSold(prv) },
    daily: [...dayIdx.values()],
    heat,
    modes: [...modes.values()].sort((a, b) => b.revenue - a.revenue),
    items: [...stat.values()],
    me,
  };
}

/** Rankings derived from item stats. */
export function rankings(items: ItemStat[], take = 8) {
  const sold = items.filter((i) => i.qty > 0);
  return {
    mostOrdered: [...sold].sort((a, b) => b.qty - a.qty).slice(0, take),
    topRevenue: [...sold].sort((a, b) => b.revenue - a.revenue).slice(0, take),
    highlyRated: items.filter((i) => i.ratingCount >= 3).sort((a, b) => b.avgRating! - a.avgRating! || b.ratingCount - a.ratingCount).slice(0, take),
    trending: sold.filter((i) => i.growth != null && i.qty >= 3 && i.growth > 0).sort((a, b) => b.growth! - a.growth!).slice(0, take),
    slowMovers: items.filter((i) => i.available).sort((a, b) => a.qty - b.qty || a.revenue - b.revenue).slice(0, take),
  };
}
