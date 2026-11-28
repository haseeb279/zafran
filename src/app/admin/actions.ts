"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { OrderStatus, Prisma, Role } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { LOCALES, slugify } from "@/lib/i18n";
import { toMinor } from "@/lib/money";
import { patchSecrets } from "@/lib/secrets";
import { after } from "next/server";
import { randomBytes } from "node:crypto";
import { awardPoints } from "@/lib/loyalty";
import { notifyStatusChanged, sendTestMessage } from "@/lib/notify";
import { SESSION_COOKIE, signSession } from "@/lib/session";
import { getTenant } from "@/lib/tenant";
import type { Content, L, Locale, Mode, Seo, Settings, Theme } from "@/lib/types";

export type FormState = { ok?: boolean; error?: string; at?: number } | null;
const ok = (): FormState => ({ ok: true, at: Date.now() });
const fail = (error: string): FormState => ({ error, at: Date.now() });
const json = (v: unknown) => v as Prisma.InputJsonValue;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || undefined;
const int = (fd: FormData, k: string, d = 0) => {
  const n = parseInt(str(fd, k), 10);
  return Number.isFinite(n) ? n : d;
};
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const readL = (fd: FormData, k: string, locales: Locale[]): L =>
  Object.fromEntries(locales.map((l) => [l, str(fd, `${k}.${l}`)]).filter(([, v]) => v));

function refresh() {
  revalidatePath("/", "layout");
}

/* ---------------- Auth ---------------- */

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const tenant = await getTenant();
  const email = str(fd, "email").toLowerCase();
  const user = await db.adminUser.findUnique({ where: { tenantId_email: { tenantId: tenant.id, email } } });
  // Constant-ish time: always run bcrypt
  const valid = await bcrypt.compare(str(fd, "password"), user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!user || !valid) return fail("Invalid email or password");
  const token = await signSession({ uid: user.id, tid: tenant.id, role: user.role });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* ---------------- Menu ---------------- */

const optionGroupsSchema = z.array(
  z.object({
    name: z.record(z.string()),
    min: z.number().int().min(0).max(20),
    max: z.number().int().min(1).max(20),
    options: z.array(z.object({ name: z.record(z.string()), priceDelta: z.number().int() })).min(1).max(30),
  }),
).max(10);

async function uniqueSlug(tenantId: string, base: string, excludeId?: string) {
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await db.menuItem.findUnique({ where: { tenantId_slug: { tenantId, slug } } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
}

export async function saveItemAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const id = optStr(fd, "id");
  const name = readL(fd, "name", tenant.locales);
  if (!name.en && !Object.values(name).some(Boolean)) return fail("Dish name is required");
  const categoryId = str(fd, "categoryId");
  const cat = await db.category.findFirst({ where: { id: categoryId, tenantId: tenant.id } });
  if (!cat) return fail("Choose a category");

  let groups: z.infer<typeof optionGroupsSchema> = [];
  try {
    groups = optionGroupsSchema.parse(JSON.parse(str(fd, "optionGroups") || "[]"));
  } catch {
    return fail("Option groups are incomplete — every group needs a name and at least one option");
  }
  if (groups.some((g) => g.min > g.max)) return fail("An option group has min greater than max");

  const slug = await uniqueSlug(tenant.id, slugify(str(fd, "slug") || name.en || Object.values(name)[0] || "dish"), id);
  const price = toMinor(fd.get("price"), tenant.currency);
  if (price <= 0) return fail("Price must be greater than zero");

  const data = {
    categoryId,
    slug,
    name: json(name),
    description: json(readL(fd, "description", tenant.locales)),
    price,
    compareAtPrice: str(fd, "compareAtPrice") ? toMinor(fd.get("compareAtPrice"), tenant.currency) : null,
    image: optStr(fd, "image") ?? null,
    tags: fd.getAll("tags").map(String),
    spiceLevel: Math.max(0, Math.min(3, int(fd, "spiceLevel"))),
    spiceAdjustable: bool(fd, "spiceAdjustable"),
    costPrice: str(fd, "costPrice") ? toMinor(fd.get("costPrice"), tenant.currency) : null,
    unavailableAt: fd.getAll("soldOutAt").map(String),
    calories: str(fd, "calories") ? int(fd, "calories") : null,
    available: bool(fd, "available"),
    featured: bool(fd, "featured"),
    sort: int(fd, "sort"),
    seoTitle: json(readL(fd, "seoTitle", tenant.locales)),
    seoDescription: json(readL(fd, "seoDescription", tenant.locales)),
  };
  const groupCreate = groups.map((g, gi) => ({
    name: json(g.name),
    min: g.min,
    max: g.max,
    sort: gi,
    options: { create: g.options.map((o, oi) => ({ name: json(o.name), priceDelta: o.priceDelta, sort: oi })) },
  }));

  if (id) {
    const existing = await db.menuItem.findFirst({ where: { id, tenantId: tenant.id } });
    if (!existing) return fail("Dish not found");
    await db.$transaction([
      db.optionGroup.deleteMany({ where: { itemId: id } }),
      db.menuItem.update({ where: { id }, data: { ...data, optionGroups: { create: groupCreate } } }),
    ]);
  } else {
    await db.menuItem.create({ data: { ...data, tenantId: tenant.id, optionGroups: { create: groupCreate } } });
  }
  refresh();
  redirect("/admin/menu?saved=1");
}

export async function toggleItemAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER", "STAFF"]);
  const id = str(fd, "id");
  const field = str(fd, "field") === "featured" ? "featured" : "available";
  const item = await db.menuItem.findFirst({ where: { id, tenantId: tenant.id } });
  if (item) await db.menuItem.update({ where: { id }, data: { [field]: !item[field] } });
  refresh();
}

export async function deleteItemAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  await db.menuItem.deleteMany({ where: { id: str(fd, "id"), tenantId: tenant.id } });
  refresh();
  redirect("/admin/menu");
}

export async function saveCategoryAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const id = optStr(fd, "id");
  const name = readL(fd, "name", tenant.locales);
  if (!Object.values(name).some(Boolean)) return fail("Category name is required");
  const data = {
    name: json(name),
    description: json(readL(fd, "description", tenant.locales)),
    sort: int(fd, "sort"),
    active: id ? bool(fd, "active") : true,
    days: fd.getAll("days").map(Number).filter((d) => d >= 0 && d <= 6),
    fromTime: /^\d{2}:\d{2}$/.test(str(fd, "fromTime")) ? str(fd, "fromTime") : null,
    toTime: /^\d{2}:\d{2}$/.test(str(fd, "toTime")) ? str(fd, "toTime") : null,
    startDate: str(fd, "startDate") ? new Date(`${str(fd, "startDate")}T00:00:00Z`) : null,
    endDate: str(fd, "endDate") ? new Date(`${str(fd, "endDate")}T00:00:00Z`) : null,
  };
  if (id) {
    await db.category.updateMany({ where: { id, tenantId: tenant.id }, data });
  } else {
    let slug = slugify(name.en || Object.values(name)[0]!);
    if (await db.category.findUnique({ where: { tenantId_slug: { tenantId: tenant.id, slug } } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.category.create({ data: { ...data, slug, tenantId: tenant.id } });
  }
  refresh();
  return ok();
}

export async function deleteCategoryAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const id = str(fd, "id");
  const count = await db.menuItem.count({ where: { categoryId: id, tenantId: tenant.id } });
  if (count === 0) await db.category.deleteMany({ where: { id, tenantId: tenant.id } });
  refresh();
}

/* ---------------- Orders ---------------- */

const STATUSES: OrderStatus[] = ["RECEIVED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"];

export async function updateOrderStatusAction(fd: FormData) {
  const { tenant, user } = await requireAdmin();
  const status = str(fd, "status") as OrderStatus;
  if (!STATUSES.includes(status)) return;
  const id = str(fd, "id");
  const order = await db.order.findFirst({ where: { id, tenantId: tenant.id, ...(user.branchId ? { branchId: user.branchId } : {}) } });
  if (!order || order.status === status) return;
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id }, data: { status } });
    if (status === "COMPLETED") await awardPoints(id, tenant, tx);
    // Cancelling gives back redeemed points and any earned ones
    if (status === "CANCELLED" && order.customerId && (order.pointsRedeemed || order.pointsEarned)) {
      await tx.customer.update({ where: { id: order.customerId }, data: { points: { increment: order.pointsRedeemed - order.pointsEarned } } });
      await tx.order.update({ where: { id }, data: { pointsEarned: 0, pointsRedeemed: 0 } });
    }
  });
  after(() => notifyStatusChanged(id));
  revalidatePath("/admin", "layout");
}

/* ---------------- Content / SEO / Settings ---------------- */

export async function saveContentAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const ls = tenant.locales;
  const content: Content = {
    tagline: readL(fd, "tagline", ls),
    heroTitle: readL(fd, "heroTitle", ls),
    heroSubtitle: readL(fd, "heroSubtitle", ls),
    heroImage: optStr(fd, "heroImage"),
    announcement: readL(fd, "announcement", ls),
    aboutTitle: readL(fd, "aboutTitle", ls),
    aboutBody: readL(fd, "aboutBody", ls),
    aboutImage: optStr(fd, "aboutImage"),
    address: readL(fd, "address", ls),
    phone: str(fd, "phone"),
    whatsapp: optStr(fd, "whatsapp"),
    email: optStr(fd, "email"),
    mapUrl: optStr(fd, "mapUrl"),
    instagram: optStr(fd, "instagram"),
    hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      open: str(fd, `hours.${day}.open`) || "12:00",
      close: str(fd, `hours.${day}.close`) || "23:00",
      closed: bool(fd, `hours.${day}.closed`),
    })),
  };
  await db.tenant.update({ where: { id: tenant.id }, data: { content: json(content) } });
  refresh();
  return ok();
}

export async function saveSeoAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const list = (k: string) => str(fd, k).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 30);
  const lat = parseFloat(str(fd, "lat"));
  const lng = parseFloat(str(fd, "lng"));
  const gaId = optStr(fd, "gaId");
  if (gaId && !/^G-[A-Z0-9]+$/.test(gaId)) return fail("Google Analytics ID must look like G-XXXXXXX");
  const seo: Seo = {
    title: readL(fd, "title", tenant.locales),
    description: readL(fd, "description", tenant.locales),
    keywords: list("keywords"),
    cuisines: list("cuisines"),
    priceRange: ["$", "$$", "$$$", "$$$$"].includes(str(fd, "priceRange")) ? str(fd, "priceRange") : "$$$",
    ogImage: optStr(fd, "ogImage"),
    googleVerification: optStr(fd, "googleVerification"),
    gaId,
    geo: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : undefined,
  };
  await db.tenant.update({ where: { id: tenant.id }, data: { seo: json(seo) } });
  refresh();
  return ok();
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export async function saveSettingsAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const colors = ["primary", "accent", "background", "surface", "text", "muted"] as const;
  for (const c of colors) if (!HEX.test(str(fd, c))) return fail(`Colour "${c}" must be a hex value like #C9A45C`);

  const locales = fd.getAll("locales").map(String).filter((l): l is Locale => (LOCALES as readonly string[]).includes(l));
  if (!locales.length) return fail("Enable at least one language");
  const defaultLocale = locales.includes(str(fd, "defaultLocale") as Locale) ? str(fd, "defaultLocale") : locales[0];
  const modes = fd.getAll("modes").map(String).filter((m): m is Mode => ["delivery", "pickup", "dine_in"].includes(m));
  if (!modes.length) return fail("Enable at least one service mode");
  const currency = str(fd, "currency").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return fail("Currency must be a 3-letter ISO code");
  try {
    new Intl.DateTimeFormat("en", { timeZone: str(fd, "timezone") });
  } catch {
    return fail("Unknown timezone (use e.g. Asia/Qatar, Asia/Dubai, Asia/Karachi)");
  }

  const theme: Theme = {
    ...Object.fromEntries(colors.map((c) => [c, str(fd, c)])),
    fontDisplay: str(fd, "fontDisplay") || "Cormorant Garamond",
    fontBody: str(fd, "fontBody") || "Manrope",
    radius: `${Math.max(0, Math.min(40, int(fd, "radius", 18)))}px`,
    logoUrl: optStr(fd, "logoUrl"),
    faviconUrl: optStr(fd, "faviconUrl"),
  } as Theme;

  const free = str(fd, "freeDeliveryOver");
  const settings: Settings = {
    modes,
    deliveryFee: toMinor(fd.get("deliveryFee"), currency),
    freeDeliveryOver: free ? toMinor(free, currency) : undefined,
    minOrder: toMinor(fd.get("minOrder"), currency),
    taxRate: Math.max(0, Math.min(50, parseFloat(str(fd, "taxRate")) || 0)),
    taxInclusive: bool(fd, "taxInclusive"),
    acceptingOrders: bool(fd, "acceptingOrders"),
    prepMinutes: Math.max(5, int(fd, "prepMinutes", 30)),
    countryCode: str(fd, "countryCode").replace(/\D/g, "") || "974",
    cashEnabled: bool(fd, "cashEnabled"),
    dineInPayment: str(fd, "dineInPayment") === "upfront" ? "upfront" : "end",
    notify: tenant.settings.notify,
    loyalty: tenant.settings.loyalty,
  };

  await db.tenant.update({
    where: { id: tenant.id },
    data: { name: str(fd, "name") || tenant.name, currency, timezone: str(fd, "timezone"), locales, defaultLocale, theme: json(theme), settings: json(settings) },
  });
  refresh();
  return ok();
}

export async function savePaymentsAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const provider = ["stripe", "tap", "none"].includes(str(fd, "provider")) ? str(fd, "provider") : "none";
  const sk = optStr(fd, "stripeSecretKey"), wh = optStr(fd, "stripeWebhookSecret"), tk = optStr(fd, "tapSecretKey");
  if (sk && !/^(sk|rk)_(test|live)_/.test(sk)) return fail("That doesn't look like a Stripe secret key (sk_live_… / sk_test_…)");
  if (tk && !/^sk_(test|live)_/.test(tk)) return fail("That doesn't look like a Tap secret key (sk_live_… / sk_test_…)");
  // Blank fields keep the stored value; secrets are never sent back to the browser.
  const next = await patchSecrets(tenant.id, (cur) => ({
    ...cur,
    stripe: { secretKey: sk ?? cur.stripe?.secretKey, webhookSecret: wh ?? cur.stripe?.webhookSecret },
    tap: { secretKey: tk ?? cur.tap?.secretKey },
  }));
  if (provider === "stripe" && !next.stripe?.secretKey) return fail("Add your Stripe secret key to enable Stripe");
  if (provider === "tap" && !next.tap?.secretKey) return fail("Add your Tap secret key to enable Tap");
  await db.tenant.update({ where: { id: tenant.id }, data: { paymentProvider: provider } });
  refresh();
  return ok();
}

/* ---------------- Team ---------------- */

export async function addUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const role = (["OWNER", "MANAGER", "STAFF"].includes(str(fd, "role")) ? str(fd, "role") : "STAFF") as Role;
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email");
  if (password.length < 10) return fail("Password must be at least 10 characters");
  const exists = await db.adminUser.findUnique({ where: { tenantId_email: { tenantId: tenant.id, email } } });
  if (exists) return fail("A user with that email already exists");
  const branchId = optStr(fd, "branchId");
  if (branchId && !(await db.branch.findFirst({ where: { id: branchId, tenantId: tenant.id } }))) return fail("Unknown branch");
  await db.adminUser.create({ data: { tenantId: tenant.id, email, name: str(fd, "name") || email, role, branchId: branchId ?? null, passwordHash: await bcrypt.hash(password, 12) } });
  revalidatePath("/admin/team");
  return ok();
}

export async function removeUserAction(fd: FormData) {
  const { tenant, user } = await requireAdmin(["OWNER"]);
  const id = str(fd, "id");
  if (id !== user.id) await db.adminUser.deleteMany({ where: { id, tenantId: tenant.id } });
  revalidatePath("/admin/team");
}

/* ---------------- Branches ---------------- */

export async function saveBranchAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const id = optStr(fd, "id");
  const name = readL(fd, "name", tenant.locales);
  if (!Object.values(name).some(Boolean)) return fail("Branch name is required");
  const lat = parseFloat(str(fd, "lat")), lng = parseFloat(str(fd, "lng"));
  const data = {
    name: json(name),
    address: json(readL(fd, "address", tenant.locales)),
    phone: str(fd, "phone"),
    whatsapp: optStr(fd, "whatsapp") ?? null,
    mapUrl: optStr(fd, "mapUrl") ?? null,
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    acceptingOrders: bool(fd, "acceptingOrders"),
    active: bool(fd, "active"),
    sort: int(fd, "sort"),
    hours: json(
      [0, 1, 2, 3, 4, 5, 6].map((day) => ({
        day,
        open: str(fd, `hours.${day}.open`) || "12:00",
        close: str(fd, `hours.${day}.close`) || "23:00",
        closed: bool(fd, `hours.${day}.closed`),
      })),
    ),
  };
  if (id) await db.branch.updateMany({ where: { id, tenantId: tenant.id }, data });
  else {
    let slug = slugify(name.en || Object.values(name)[0]!);
    if (await db.branch.findUnique({ where: { tenantId_slug: { tenantId: tenant.id, slug } } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.branch.create({ data: { ...data, slug, tenantId: tenant.id } });
  }
  refresh();
  redirect("/admin/branches");
}

export async function deleteBranchAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER"]);
  const count = await db.branch.count({ where: { tenantId: tenant.id } });
  if (count > 1) await db.branch.deleteMany({ where: { id: str(fd, "id"), tenantId: tenant.id } });
  refresh();
  redirect("/admin/branches");
}

/* ---------------- Tables & bills ---------------- */

/** Accepts "1-12", "T1, T2, Patio 3" or a mix. */
function parseLabels(input: string) {
  const out: string[] = [];
  for (const part of input.split(",").map((x) => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\D*)(\d+)\s*-\s*(\d+)$/);
    if (m) for (let i = +m[2]; i <= +m[3] && out.length < 200; i++) out.push(`${m[1]}${i}`);
    else out.push(part.slice(0, 20));
  }
  return [...new Set(out)];
}

export async function addTablesAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const branch = await db.branch.findFirst({ where: { id: str(fd, "branchId"), tenantId: tenant.id } });
  if (!branch) return fail("Choose a branch");
  const labels = parseLabels(str(fd, "labels"));
  if (!labels.length) return fail("Enter table numbers, e.g. 1-12");
  const existing = new Set((await db.diningTable.findMany({ where: { branchId: branch.id }, select: { label: true } })).map((t) => t.label));
  const fresh = labels.filter((l) => !existing.has(l));
  await db.diningTable.createMany({
    data: fresh.map((label) => ({ tenantId: tenant.id, branchId: branch.id, label, token: randomBytes(9).toString("base64url"), seats: int(fd, "seats") || null })),
  });
  revalidatePath("/admin/tables");
  return ok();
}

export async function deleteTableAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  await db.diningTable.deleteMany({ where: { id: str(fd, "id"), tenantId: tenant.id } });
  revalidatePath("/admin/tables");
}

export async function regenerateTableTokenAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  await db.diningTable.updateMany({ where: { id: str(fd, "id"), tenantId: tenant.id }, data: { token: randomBytes(9).toString("base64url") } });
  revalidatePath("/admin/tables");
}

export async function ackTableAction(fd: FormData) {
  const { tenant } = await requireAdmin();
  await db.tableSession.updateMany({ where: { id: str(fd, "id"), tenantId: tenant.id }, data: { waiterCalled: false, ...(str(fd, "what") === "bill" ? { billRequested: false } : {}) } });
  revalidatePath("/admin", "layout");
}

/** Settle the remainder at the counter (cash/card) and free the table. */
export async function closeSessionAction(fd: FormData) {
  const { tenant } = await requireAdmin();
  const id = str(fd, "id");
  const s = await db.tableSession.findFirst({ where: { id, tenantId: tenant.id, status: "OPEN" } });
  if (!s) return;
  await db.$transaction(async (tx) => {
    await tx.order.updateMany({ where: { sessionId: id, status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } }, data: { paymentStatus: "PAID", status: "COMPLETED" } });
    const done = await tx.order.findMany({ where: { sessionId: id, status: "COMPLETED" }, select: { id: true } });
    for (const o of done) await awardPoints(o.id, tenant, tx);
    await tx.tableSession.update({ where: { id }, data: { status: "CLOSED", closedAt: new Date(), billRequested: false, waiterCalled: false } });
  });
  revalidatePath("/admin", "layout");
}

/* ---------------- Promotions ---------------- */

export async function savePromoAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const id = optStr(fd, "id");
  const code = str(fd, "code").toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return fail("Code must be 3–32 letters, numbers, - or _");
  const type = (["PERCENT", "FIXED", "FREE_DELIVERY"].includes(str(fd, "type")) ? str(fd, "type") : "PERCENT") as "PERCENT" | "FIXED" | "FREE_DELIVERY";
  const value = type === "PERCENT" ? Math.max(1, Math.min(100, int(fd, "value"))) : type === "FIXED" ? toMinor(fd.get("value"), tenant.currency) : 0;
  if (type !== "FREE_DELIVERY" && value <= 0) return fail("Enter a discount value");
  const data = {
    code,
    type,
    value,
    description: optStr(fd, "description") ?? null,
    maxDiscount: str(fd, "maxDiscount") ? toMinor(fd.get("maxDiscount"), tenant.currency) : null,
    minOrder: toMinor(fd.get("minOrder"), tenant.currency),
    startsAt: str(fd, "startsAt") ? new Date(str(fd, "startsAt")) : null,
    endsAt: str(fd, "endsAt") ? new Date(str(fd, "endsAt")) : null,
    maxUses: str(fd, "maxUses") ? int(fd, "maxUses") : null,
    perCustomer: str(fd, "perCustomer") ? int(fd, "perCustomer") : null,
    active: bool(fd, "active"),
  };
  const clash = await db.promo.findUnique({ where: { tenantId_code: { tenantId: tenant.id, code } } });
  if (clash && clash.id !== id) return fail("That code already exists");
  if (id) await db.promo.updateMany({ where: { id, tenantId: tenant.id }, data });
  else await db.promo.create({ data: { ...data, tenantId: tenant.id } });
  revalidatePath("/admin/promotions");
  return ok();
}

export async function deletePromoAction(fd: FormData) {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  await db.promo.deleteMany({ where: { id: str(fd, "id"), tenantId: tenant.id } });
  revalidatePath("/admin/promotions");
}

/* ---------------- Loyalty ---------------- */

export async function saveLoyaltyAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const loyalty = {
    enabled: bool(fd, "enabled"),
    pointsPerUnit: Math.max(0, parseFloat(str(fd, "pointsPerUnit")) || 0),
    pointValue: Math.max(0, int(fd, "pointValue")),
    minRedeem: Math.max(0, int(fd, "minRedeem")),
    maxRedeemPercent: Math.max(0, Math.min(100, int(fd, "maxRedeemPercent", 50))),
  };
  await db.tenant.update({ where: { id: tenant.id }, data: { settings: json({ ...tenant.settings, loyalty }) } });
  refresh();
  return ok();
}

export async function adjustPointsAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER", "MANAGER"]);
  const delta = int(fd, "delta");
  const c = await db.customer.findFirst({ where: { id: str(fd, "id"), tenantId: tenant.id } });
  if (!c || !delta) return fail("Enter a points adjustment");
  await db.customer.update({ where: { id: c.id }, data: { points: Math.max(0, c.points + delta) } });
  revalidatePath("/admin/customers");
  return ok();
}

/* ---------------- Notifications ---------------- */

export async function saveNotificationsAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const notify = {
    whatsappEnabled: bool(fd, "whatsappEnabled"),
    staffNumbers: str(fd, "staffNumbers").split(/[\n,]/).map((x) => x.trim()).filter(Boolean).slice(0, 10),
    newOrderTemplate: str(fd, "newOrderTemplate") || "new_order_alert",
    statusTemplate: str(fd, "statusTemplate") || "order_status_update",
    templateLanguage: str(fd, "templateLanguage") || "en",
    notifyCustomers: bool(fd, "notifyCustomers"),
  };
  const url = optStr(fd, "webhookUrl");
  if (url && !/^https:\/\//.test(url)) return fail("Webhook URL must start with https://");
  await patchSecrets(tenant.id, (cur) => ({
    ...cur,
    whatsapp: {
      accessToken: optStr(fd, "waToken") ?? cur.whatsapp?.accessToken,
      phoneNumberId: optStr(fd, "waPhoneId") ?? cur.whatsapp?.phoneNumberId,
    },
    webhook: {
      url: bool(fd, "clearWebhook") ? undefined : (url ?? cur.webhook?.url),
      signingSecret: optStr(fd, "webhookSecret") ?? cur.webhook?.signingSecret,
    },
  }));
  await db.tenant.update({ where: { id: tenant.id }, data: { settings: json({ ...tenant.settings, notify }) } });
  refresh();
  return ok();
}

export async function testNotificationAction(_: FormState, fd: FormData): Promise<FormState> {
  const { tenant } = await requireAdmin(["OWNER"]);
  const r = await sendTestMessage(tenant, str(fd, "to") || tenant.settings.notify.staffNumbers[0] || "");
  if (!r.whatsapp && !r.webhook) return fail("Nothing delivered — check the WhatsApp credentials / template, or the webhook URL");
  return { ok: true, at: Date.now() };
}
