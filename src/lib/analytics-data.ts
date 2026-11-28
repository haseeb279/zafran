import { db } from "./db";
import { tr } from "./i18n";
import { addDays, todayYmd, zonedDayStart } from "./hours";
import { computeAnalytics, type AOrder } from "./analytics";
import type { L, TenantView } from "./types";

export const PRESETS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "mtd", label: "This month" },
  { key: "ytd", label: "This year" },
] as const;

/** Resolves ?range= / ?from=&to= into an inclusive local-date window plus the equal-length previous window. */
export function resolveRange(tz: string, sp: { range?: string; from?: string; to?: string }) {
  const today = todayYmd(tz);
  const valid = (x?: string) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : undefined);
  let from: string, to: string, key: string;
  if (valid(sp.from) && valid(sp.to) && sp.from! <= sp.to!) {
    [from, to, key] = [sp.from!, sp.to!, "custom"];
  } else {
    key = PRESETS.some((p) => p.key === sp.range) ? sp.range! : "30d";
    to = today;
    from =
      key === "today" ? today : key === "7d" ? addDays(today, -6) : key === "90d" ? addDays(today, -89) : key === "mtd" ? `${today.slice(0, 8)}01` : key === "ytd" ? `${today.slice(0, 4)}-01-01` : addDays(today, -29);
  }
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1;
  if (days > 400) from = addDays(to, -399);
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  return { key, from, to, prevFrom, prevTo, days };
}

export async function loadAnalytics(tenant: TenantView, sp: { range?: string; from?: string; to?: string; branch?: string }, lockBranch?: string | null) {
  const tz = tenant.timezone;
  const r = resolveRange(tz, sp);
  const branchId = lockBranch ?? (sp.branch || undefined);
  const where = (a: string, b: string) => ({
    tenantId: tenant.id,
    ...(branchId ? { branchId } : {}),
    createdAt: { gte: zonedDayStart(a, tz), lt: zonedDayStart(addDays(b, 1), tz) },
  });
  const select = {
    createdAt: true, total: true, discount: true, mode: true, status: true, rating: true,
    items: { select: { itemId: true, name: true, quantity: true, lineTotal: true, rating: true } },
  } as const;
  const [orders, prev, menu] = await Promise.all([
    db.order.findMany({ where: where(r.from, r.to), select }),
    db.order.findMany({ where: where(r.prevFrom, r.prevTo), select }),
    db.menuItem.findMany({ where: { tenantId: tenant.id }, include: { category: true } }),
  ]);
  const data = computeAnalytics(orders as AOrder[], prev as AOrder[], menu.map((m) => ({
    id: m.id,
    name: tr(m.name as L, "en"),
    category: tr(m.category.name as L, "en"),
    price: m.price,
    costPrice: m.costPrice,
    available: m.available,
  })), { tz, fromYmd: r.from, toYmd: r.to });
  return { range: r, data, branchId: branchId ?? null };
}
