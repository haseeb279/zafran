import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { normPhone, peekOtp, redeemable } from "@/lib/loyalty";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const schema = z.object({ phone: z.string().trim().min(6).max(20), otp: z.string().trim().min(4).max(8), subtotal: z.number().int().min(0) });

/** After the code is entered: shows balance and how many points can be used on this order. */
export async function POST(req: Request) {
  const tenant = await getTenant();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const c = await db.customer.findUnique({ where: { tenantId_phone: { tenantId: tenant.id, phone: normPhone(p.data.phone, tenant.settings.countryCode) } } });
  if (!c || !(await peekOtp(c.id, p.data.otp))) return NextResponse.json({ error: "otp" }, { status: 422 });
  const r = redeemable(c.points, p.data.subtotal, tenant);
  return NextResponse.json({ balance: c.points, usable: r.points, value: r.value });
}
