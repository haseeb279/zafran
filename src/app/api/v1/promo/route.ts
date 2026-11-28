import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluatePromo } from "@/lib/promo";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const schema = z.object({ code: z.string().trim().min(2).max(32), subtotal: z.number().int().min(0), phone: z.string().max(20).optional() });

/** Lets the checkout preview a code. Checkout re-validates it; this is display only. */
export async function POST(req: Request) {
  const tenant = await getTenant();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "promo_invalid" }, { status: 400 });
  const r = await evaluatePromo(tenant.id, p.data.code, p.data.subtotal, p.data.phone);
  if ("error" in r) return NextResponse.json(r, { status: 422 });
  return NextResponse.json({ code: r.promo.code, discount: r.discount, freeDelivery: r.freeDelivery, description: r.promo.description });
}
