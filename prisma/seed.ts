/* Demo tenant "Dastarkhwan" — Indian · Pakistani · Arabic, two branches in Doha, 60 days of history. Run: npm run db:seed */
import { randomBytes, randomUUID } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  COST_SHARE, DEMO_BRANCHES, DEMO_CONTENT, DEMO_NAMES, DEMO_PROMOS, DEMO_SEO, DEMO_SETTINGS, MENU, NO_SPICE_CATEGORIES, generateDemoOrders,
} from "./demo-data";

const db = new PrismaClient();
const j = (v: unknown) => v as Prisma.InputJsonValue;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function expand(spec: string) {
  const [a, b] = spec.split("-").map(Number);
  return Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
}

async function main() {
  const existing = await db.tenant.findUnique({ where: { slug: "dastarkhwan" } });
  if (existing) await db.tenant.delete({ where: { id: existing.id } });

  const tenant = await db.tenant.create({
    data: {
      slug: "dastarkhwan",
      name: "Dastarkhwan",
      currency: "QAR",
      timezone: "Asia/Qatar",
      locales: ["en", "ar", "ur"],
      defaultLocale: "en",
      orderSeq: 1000,
      domains: { create: [{ host: "localhost" }, { host: "127.0.0.1" }] },
      theme: j({}),
      content: j(DEMO_CONTENT),
      seo: j(DEMO_SEO),
      settings: j(DEMO_SETTINGS),
    },
  });

  // Branches + tables
  const branches = [];
  for (const [i, b] of DEMO_BRANCHES.entries()) {
    const br = await db.branch.create({
      data: {
        tenantId: tenant.id, slug: b.slug, name: j(b.name), address: j(b.address), phone: b.phone, whatsapp: b.whatsapp, lat: b.lat, lng: b.lng, sort: i,
        mapUrl: `https://maps.google.com/?q=${b.lat},${b.lng}`,
        hours: j((DEMO_CONTENT as { hours: unknown }).hours),
      },
    });
    await db.diningTable.createMany({
      data: expand(b.tables).map((label) => ({ tenantId: tenant.id, branchId: br.id, label, token: randomBytes(9).toString("base64url"), seats: Number(label) % 3 === 0 ? 6 : 4 })),
    });
    branches.push(br);
  }

  // Staff
  await db.adminUser.createMany({
    data: [
      { tenantId: tenant.id, email: "owner@demo.com", name: "Demo Owner", role: "OWNER", passwordHash: await bcrypt.hash("ChangeMe!2026", 12) },
      { tenantId: tenant.id, email: "kitchen.pearl@demo.com", name: "Pearl Kitchen", role: "STAFF", branchId: branches[1].id, passwordHash: await bcrypt.hash("ChangeMe!2026", 12) },
    ],
  });

  // Menu
  const flat: { id: string; name: string; cat: string; price: number }[] = [];
  for (const [ci, section] of MENU.entries()) {
    const cat = await db.category.create({
      data: {
        tenantId: tenant.id, slug: slug(section.cat.en), name: j(section.cat), sort: ci,
        fromTime: section.schedule?.fromTime ?? null, toTime: section.schedule?.toTime ?? null, days: section.schedule?.days ?? [],
      },
    });
    for (const [ii, it] of section.items.entries()) {
      const item = await db.menuItem.create({
        data: {
          tenantId: tenant.id, categoryId: cat.id, slug: slug(it.name.en), name: j(it.name), description: j(it.desc),
          price: it.price * 100,
          costPrice: Math.round(it.price * 100 * (COST_SHARE[section.cat.en] ?? 0.3) * (0.85 + ((ii * 37) % 30) / 100)),
          tags: it.tags ?? [], spiceLevel: it.spice ?? 0, featured: it.featured ?? false, sort: ii,
          spiceAdjustable: !NO_SPICE_CATEGORIES.includes(section.cat.en) && section.cat.en !== "Weekend Breakfast",
          // Demo: Umm Ali is sold out at The Pearl
          unavailableAt: it.name.en === "Umm Ali" ? [branches[1].id] : [],
          optionGroups: {
            create: (it.groups ?? []).map((g, gi) => ({
              name: j(g.name), min: g.min, max: g.max, sort: gi,
              options: { create: g.options.map((o, oi) => ({ name: j(o.name), priceDelta: o.delta * 100, sort: oi })) },
            })),
          },
        },
      });
      flat.push({ id: item.id, name: it.name.en, cat: section.cat.en, price: it.price * 100 });
    }
  }

  // Promotions
  await db.promo.createMany({ data: DEMO_PROMOS.map((p) => ({ ...p, tenantId: tenant.id })) });

  // History
  const history = generateDemoOrders(flat);
  const customers = new Map<number, { id: string; phone: string; name: string; orders: number; spent: number; points: number; last: Date }>();
  const orderRows: Prisma.OrderCreateManyInput[] = [];
  const itemRows: Prisma.OrderItemCreateManyInput[] = [];
  let seq = 1000;
  for (const h of history) {
    const c = customers.get(h.customer) ?? {
      id: randomUUID(), phone: `9745${String(5000000 + h.customer * 7919).slice(0, 7)}`, name: DEMO_NAMES[h.customer % DEMO_NAMES.length], orders: 0, spent: 0, points: 0, last: h.createdAt,
    };
    customers.set(h.customer, c);
    const id = randomUUID();
    const lines = h.items.map((i) => ({ ...i, item: flat[i.idx] }));
    const subtotal = lines.reduce((a, l) => a + l.item.price * l.qty, 0);
    const discount = h.promo === "WELCOME10" && subtotal >= 5000 ? Math.min(3000, Math.round(subtotal * 0.1)) : h.promo === "FAMILY25" && subtotal >= 20000 ? 2500 : 0;
    const deliveryFee = h.mode === "DELIVERY" && subtotal < 15000 ? 1500 : 0;
    const total = subtotal - discount + deliveryFee;
    const pointsEarned = h.status === "COMPLETED" ? Math.floor(total / 100) : 0;
    if (h.status === "COMPLETED") {
      c.orders++; c.spent += total; c.points += pointsEarned; c.last = h.createdAt;
    }
    orderRows.push({
      id, tenantId: tenant.id, number: ++seq, branchId: branches[h.branch].id, customerId: c.id, status: h.status, mode: h.mode, locale: "en",
      customerName: c.name, phone: `+${c.phone}`, subtotal, discount, deliveryFee, total, currency: "QAR",
      promoCode: discount ? h.promo : null, pointsEarned,
      tableLabel: h.mode === "DINE_IN" ? String(1 + (seq % (h.branch === 0 ? 12 : 8))) : null,
      paymentMethod: h.mode === "DELIVERY" && seq % 2 ? "ONLINE" : "CASH", paymentStatus: h.status === "COMPLETED" ? "PAID" : "UNPAID",
      rating: h.rating, ratedAt: h.rating ? h.createdAt : null, createdAt: h.createdAt, updatedAt: h.createdAt,
    });
    for (const l of lines) {
      itemRows.push({ orderId: id, itemId: l.item.id, name: l.item.name, unitPrice: l.item.price, quantity: l.qty, lineTotal: l.item.price * l.qty, spice: l.spice, rating: l.rating, options: [] });
    }
  }
  await db.customer.createMany({
    data: [...customers.values()].map((c) => ({ id: c.id, tenantId: tenant.id, phone: c.phone, name: c.name, orderCount: c.orders, totalSpent: c.spent, points: c.points, lastOrderAt: c.last })),
  });
  for (let i = 0; i < orderRows.length; i += 500) await db.order.createMany({ data: orderRows.slice(i, i + 500) });
  for (let i = 0; i < itemRows.length; i += 1000) await db.orderItem.createMany({ data: itemRows.slice(i, i + 1000) });

  // Live service right now: kitchen tickets + two open tables
  const byName = (n: string) => flat.find((f) => f.name === n)!;
  const table4 = await db.diningTable.findFirst({ where: { branchId: branches[0].id, label: "4" } });
  const session = await db.tableSession.create({ data: { tenantId: tenant.id, tableId: table4!.id, billRequested: true } });
  type Live = { mins: number; status: "RECEIVED" | "PREPARING" | "READY"; mode: "DINE_IN" | "DELIVERY" | "PICKUP"; table?: string; items: [string, number, string | null, string | null][] };
  const live = ([
    { mins: 2, status: "RECEIVED", mode: "DELIVERY", items: [["Hyderabadi Lamb Dum Biryani", 1, "spicy", "Extra raita please"], ["Garlic Butter Naan", 2, null, null]] },
    { mins: 6, status: "RECEIVED", mode: "DINE_IN", table: "7", items: [["Lahori Chicken Karahi", 1, "mild", "No green chilli — kids at the table"], ["Tandoori Roti", 4, null, null], ["Mango Lassi", 2, null, null]] },
    { mins: 14, status: "PREPARING", mode: "DINE_IN", table: "4", items: [["Royal Mixed Grill", 1, "normal", null], ["Hummus Beiruti", 1, null, null]] },
    { mins: 31, status: "PREPARING", mode: "PICKUP", items: [["Murgh Makhani", 2, "normal", null], ["Peshawari Naan", 2, null, null]] },
    { mins: 38, status: "READY", mode: "DELIVERY", items: [["Lamb Mandi", 1, "normal", null], ["Kunafa Nabulsi", 1, null, "Cut in 4"]] },
  ] as Live[]).map((x) => ({ ...x, items: x.items.map(([n, q, s, note]) => [n === "Mango Lassi" ? "Alphonso Mango Lassi" : n, q, s, note]) as Live["items"] }));
  for (const l of live) {
    const sub = l.items.reduce((a, [n, q]) => a + byName(n).price * q, 0);
    await db.order.create({
      data: {
        tenantId: tenant.id, number: ++seq, branchId: branches[0].id, status: l.status, mode: l.mode, locale: "en",
        customerName: l.table ? `Table ${l.table}` : "Rahul Menon", phone: "+97455001234", subtotal: sub, total: sub + (l.mode === "DELIVERY" ? 1500 : 0),
        deliveryFee: l.mode === "DELIVERY" ? 1500 : 0, currency: "QAR",
        paymentMethod: l.table ? "TAB" : "CASH", tableLabel: l.table ?? null, sessionId: l.table === "4" ? session.id : null,
        createdAt: new Date(Date.now() - l.mins * 60000),
        items: { create: l.items.map(([n, q, s, note]) => ({ itemId: byName(n).id, name: n, unitPrice: byName(n).price, quantity: q, lineTotal: byName(n).price * q, spice: s, note })) },
      },
    });
  }
  await db.tenant.update({ where: { id: tenant.id }, data: { orderSeq: seq } });

  console.log(`✓ Seeded Dastarkhwan: ${flat.length} dishes, ${orderRows.length} historical orders, ${customers.size} guests, 2 branches, 20 tables`);
  console.log("  Site  → http://localhost:3000");
  console.log("  Admin → http://localhost:3000/admin  (owner@demo.com / ChangeMe!2026)");
}

main().finally(() => db.$disconnect());
