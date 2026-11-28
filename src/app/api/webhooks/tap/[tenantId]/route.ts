import { NextResponse } from "next/server";
import { settleRef } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Tap posts the charge here. The body is never trusted: settleRef re-fetches the charge
 * from Tap with the tenant's secret key and only a CAPTURED charge settles anything.
 */
export async function POST(req: Request, { params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id || !/^chg_[A-Za-z0-9]+$/.test(body.id)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  await settleRef(tenantId, body.id, "tap");
  return NextResponse.json({ received: true });
}
