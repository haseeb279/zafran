import { z } from "zod";
import { db } from "./db";
import { getBranches } from "./branch";
import { LOCALES, tr } from "./i18n";
import { normPhone, redeemable, verifyOtp } from "./loyalty";
import { computeTotals } from "./pricing";
import { evaluatePromo } from "./promo";
import { isScheduledNow } from "./schedule";
import { SPICES, type Locale, type Spice, type TenantView } from "./types";
import { getActiveProvider } from "./payments";

export const checkoutSchema = z.object({
  locale: z.enum(LOCALES),
  mode: z.enum(["delivery", "pickup", "dine_in"]),
  payment: z.enum(["online", "cash", "tab"]),
  branchId: z.string().max(40).optional(),
  tableToken: z.string().max(64).optional(),
  tableLabel: z.string().trim().max(20).optional(),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(6).max(20).regex(/^[+\d\s()-]+$/),
    email: z.string().trim().email().max(120).optional(),
    address: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(300).optional(),
  }),
  lines: z
    .array(
      z.object({
        itemId: z.string().min(1).max(40),
        qty: z.number().int().min(1).max(50),
        optionIds: z.array(z.string().max(40)).max(20),
        spice: z.enum(["mild", "normal", "spicy"]).optional(),
        note: z.string().trim().max(140).optional(),
      }),
    )
    .min(1)
    .max(60),
  promoCode: z.string().trim().max(32).optional(),
  redeem: z.object({ points: z.number().int().min(1), otp: z.string().trim().min(4).max(8) }).optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type CheckoutCode =
  | "closed" | "min_order" | "unavailable" | "mode" | "invalid" | "payment" | "table" | "branch"
  | "promo_invalid" | "promo_expired" | "promo_min" | "promo_used" | "otp";

export class CheckoutError extends Error {
  constructor(public code: CheckoutCode) {
    super(code);
  }
}

/** Resolve "which table?" from a QR token or a typed number. */
async function resolveTable(tenant: TenantView, input: CheckoutInput, branchId: string | null) {
  if (input.tableToken) {
    const t = await db.diningTable.findFirst({ where: { token: input.tableToken, tenantId: tenant.id, active: true } });
    if (!t) throw new CheckoutError("table");
    return { table: t, label: t.label, branchId: t.branchId };
  }
  const label = input.tableLabel?.trim();
  if (!label) throw new CheckoutError("table");
  const anyTables = await db.diningTable.count({ where: { tenantId: tenant.id, ...(branchId ? { branchId } : {}) } });
  if (!anyTables) return { table: null, label, branchId }; // restaurant hasn't set up tables: accept free text
  const t = await db.diningTable.findFirst({ where: { tenantId: tenant.id, label, active: true, ...(branchId ? { branchId } : {}) } });
  if (!t) throw new CheckoutError("table");
  return { table: t, label: t.label, branchId: t.branchId };
}

/**
 * Authoritative order creation. Prices, options, fees, discounts, points and tax are
 * ALWAYS recomputed from the database — the client only sends ids, quantities and choices.
 */
export async function createOrder(tenant: TenantView, input: CheckoutInput) {
  const s = tenant.settings;
  if (!s.acceptingOrders) throw new CheckoutError("closed");
  if (!s.modes.includes(input.mode)) throw new CheckoutError("mode");
  if (input.mode === "delivery" && !input.customer.address) throw new CheckoutError("invalid");

  // Branch
  const branches = await getBranches(tenant.id);
  let branchId: string | null = null;
  if (branches.length) {
    const b = branches.find((x) => x.id === input.branchId) ?? (branches.length === 1 ? branches[0] : null);
    if (!b) throw new CheckoutError("branch");
    if (!b.acceptingOrders) throw new CheckoutError("closed");
    branchId = b.id;
  }

  // Table (dine-in)
  let table: Awaited<ReturnType<typeof resolveTable>> | null = null;
  if (input.mode === "dine_in") {
    table = await resolveTable(tenant, input, branchId);
    branchId = table.branchId ?? branchId;
  }

  // Payment method rules
  const payAtEnd = input.mode === "dine_in" && s.dineInPayment === "end" && Boolean(table?.table);
  if (input.payment === "tab" && !payAtEnd) throw new CheckoutError("payment");
  const active = input.payment === "online" ? await getActiveProvider(tenant) : null;
  if (input.payment === "online" && !active) throw new CheckoutError("payment");
  if (input.payment === "cash" && !s.cashEnabled && input.mode !== "dine_in") throw new CheckoutError("payment");

  // Lines
  const items = await db.menuItem.findMany({
    where: { tenantId: tenant.id, id: { in: [...new Set(input.lines.map((l) => l.itemId))] }, available: true, category: { active: true } },
    include: { optionGroups: { include: { options: true } }, category: true },
  });
  const byId = new Map(items.map((i) => [i.id, i]));
  const locale = input.locale as Locale;

  const lines = input.lines.map((l) => {
    const item = byId.get(l.itemId);
    if (!item || (branchId && item.unavailableAt.includes(branchId)) || !isScheduledNow(item.category, tenant.timezone)) throw new CheckoutError("unavailable");
    const chosen: { group: string; name: string; priceDelta: number }[] = [];
    for (const g of item.optionGroups) {
      const picks = g.options.filter((o) => l.optionIds.includes(o.id));
      if (picks.length < g.min || picks.length > g.max) throw new CheckoutError("invalid");
      picks.forEach((o) => chosen.push({ group: tr(g.name, locale), name: tr(o.name, locale), priceDelta: o.priceDelta }));
    }
    const known = item.optionGroups.flatMap((g) => g.options.map((o) => o.id));
    if (l.optionIds.some((id) => !known.includes(id))) throw new CheckoutError("invalid");
    const unitPrice = item.price + chosen.reduce((a, o) => a + o.priceDelta, 0);
    const spice: Spice | null = item.spiceAdjustable && l.spice && SPICES.includes(l.spice) ? l.spice : null;
    return {
      itemId: item.id,
      name: tr(item.name, locale),
      unitPrice,
      quantity: l.qty,
      options: chosen,
      lineTotal: unitPrice * l.qty,
      spice,
      note: l.note || null,
    };
  });

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  if (input.mode !== "dine_in" && subtotal < s.minOrder) throw new CheckoutError("min_order");

  // Promo
  let discount = 0;
  let freeDelivery = false;
  let promoId: string | null = null;
  let promoCode: string | null = null;
  if (input.promoCode) {
    const r = await evaluatePromo(tenant.id, input.promoCode, subtotal, input.customer.phone);
    if ("error" in r) throw new CheckoutError(r.error);
    discount = r.discount;
    freeDelivery = r.freeDelivery;
    promoId = r.promo.id;
    promoCode = r.promo.code;
  }

  // Customer + loyalty
  const phone = normPhone(input.customer.phone, s.countryCode);
  const existing = await db.customer.findUnique({ where: { tenantId_phone: { tenantId: tenant.id, phone } } });
  let pointsRedeemed = 0;
  if (input.redeem) {
    if (!existing || !(await verifyOtp(existing.id, input.redeem.otp))) throw new CheckoutError("otp");
    const r = redeemable(existing.points, subtotal - discount, tenant);
    pointsRedeemed = Math.min(input.redeem.points, r.points);
    discount += pointsRedeemed * s.loyalty.pointValue;
  }

  const totals = computeTotals(subtotal, s, input.mode, { discount, freeDelivery });

  const order = await db.$transaction(async (tx) => {
    const { orderSeq } = await tx.tenant.update({ where: { id: tenant.id }, data: { orderSeq: { increment: 1 } }, select: { orderSeq: true } });

    const customer = await tx.customer.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone } },
      create: { tenantId: tenant.id, phone, name: input.customer.name, email: input.customer.email, orderCount: 1, totalSpent: totals.total, lastOrderAt: new Date() },
      update: {
        name: input.customer.name,
        email: input.customer.email ?? undefined,
        orderCount: { increment: 1 },
        totalSpent: { increment: totals.total },
        lastOrderAt: new Date(),
        ...(pointsRedeemed ? { points: { decrement: pointsRedeemed } } : {}),
      },
    });
    if (promoId) await tx.promo.update({ where: { id: promoId }, data: { usedCount: { increment: 1 } } });

    let sessionId: string | null = null;
    if (table?.table) {
      const open =
        (await tx.tableSession.findFirst({ where: { tableId: table.table.id, status: "OPEN" } })) ??
        (await tx.tableSession.create({ data: { tenantId: tenant.id, tableId: table.table.id } }));
      sessionId = open.id;
    }

    return tx.order.create({
      data: {
        tenantId: tenant.id,
        number: orderSeq,
        branchId,
        customerId: customer.id,
        status: input.payment === "online" ? "PENDING_PAYMENT" : "RECEIVED",
        mode: input.mode.toUpperCase() as "DELIVERY" | "PICKUP" | "DINE_IN",
        locale,
        customerName: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email,
        address: input.mode === "delivery" ? input.customer.address : null,
        notes: input.customer.notes,
        tableLabel: table?.label ?? null,
        sessionId,
        ...totals,
        promoCode,
        pointsRedeemed,
        currency: tenant.currency,
        paymentMethod: input.payment === "online" ? "ONLINE" : input.payment === "tab" ? "TAB" : "CASH",
        paymentProvider: active?.provider.id ?? null,
        items: { create: lines },
      },
    });
  });

  return { order, online: Boolean(active) };
}
