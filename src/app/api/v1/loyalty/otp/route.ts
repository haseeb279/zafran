import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { issueOtp, normPhone } from "@/lib/loyalty";
import { sendOtp } from "@/lib/notify";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * Sends a 6-digit code to the guest's WhatsApp so only the phone's owner can spend its points.
 * Always answers { sent: true } to avoid revealing which numbers are members.
 */
export async function POST(req: Request) {
  const tenant = await getTenant();
  const p = z.object({ phone: z.string().trim().min(6).max(20) }).safeParse(await req.json().catch(() => null));
  if (!p.success || !tenant.settings.loyalty.enabled) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const c = await db.customer.findUnique({ where: { tenantId_phone: { tenantId: tenant.id, phone: normPhone(p.data.phone, tenant.settings.countryCode) } } });
  if (c && c.points >= tenant.settings.loyalty.minRedeem) {
    // Basic throttle: one code per minute
    if (c.otpExpires && c.otpExpires.getTime() - Date.now() > 9 * 60_000) return NextResponse.json({ sent: true });
    const code = await issueOtp(c.id);
    await sendOtp(tenant, c.phone, code);
  }
  return NextResponse.json({ sent: true });
}
