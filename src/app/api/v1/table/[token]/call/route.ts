import { NextResponse, after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { notifyTableEvent } from "@/lib/notify";
import { getTableByToken, openSessionFor } from "@/lib/tables";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** "Call waiter" / "Request bill" from the guest's phone → lights up on the kitchen & tables screens. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const tenant = await getTenant();
  const p = z.object({ type: z.enum(["waiter", "bill"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const table = await getTableByToken(tenant.id, token);
  if (!table) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const session = await openSessionFor(tenant.id, table.id);
  await db.tableSession.update({ where: { id: session.id }, data: p.data.type === "waiter" ? { waiterCalled: true } : { billRequested: true } });
  after(() => notifyTableEvent(tenant.id, p.data.type, table.label));
  return NextResponse.json({ ok: true });
}
