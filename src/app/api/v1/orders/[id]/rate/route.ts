import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const schema = z.object({
  overall: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
  items: z.array(z.object({ id: z.string().max(40), stars: z.number().int().min(1).max(5) })).max(60).default([]),
});

/** Guests rate a completed order once — overall and per dish. Powers "highly rated" badges and rankings. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = await getTenant();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const order = await db.order.findFirst({ where: { id, tenantId: tenant.id }, include: { items: true } });
  if (!order || !["COMPLETED", "READY"].includes(order.status)) return NextResponse.json({ error: "not_ratable" }, { status: 409 });
  if (order.ratedAt) return NextResponse.json({ error: "already_rated" }, { status: 409 });
  const own = new Set(order.items.map((i) => i.id));
  await db.$transaction([
    db.order.update({ where: { id }, data: { rating: parsed.data.overall, ratingComment: parsed.data.comment, ratedAt: new Date() } }),
    ...parsed.data.items.filter((i) => own.has(i.id)).map((i) => db.orderItem.update({ where: { id: i.id }, data: { rating: i.stars } })),
  ]);
  return NextResponse.json({ ok: true });
}
