import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { LOCALES } from "@/lib/i18n";
import { startSessionPayment } from "@/lib/payments";
import { getTableByToken, sessionSummary } from "@/lib/tables";
import { getBaseUrl, getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

const schema = z.object({
  locale: z.enum(LOCALES),
  /** "full" pays the remaining balance; "split" pays one equal share of `parts`; "amount" pays a custom amount */
  kind: z.enum(["full", "split", "amount"]),
  parts: z.number().int().min(2).max(20).optional(),
  amount: z.number().int().min(1).optional(),
  name: z.string().trim().max(80).optional(),
});

/** Pay a table bill online — whole, or split between friends (each pays their share from their own phone). */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const tenant = await getTenant();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const table = await getTableByToken(tenant.id, token);
  const open = table && (await db.tableSession.findFirst({ where: { tableId: table.id, status: "OPEN" } }));
  if (!open) return NextResponse.json({ error: "no_bill" }, { status: 404 });
  const sum = (await sessionSummary(open.id))!;
  if (sum.remaining <= 0) return NextResponse.json({ error: "settled" }, { status: 409 });

  const { kind, parts, amount: custom } = p.data;
  const amount =
    kind === "full" ? sum.remaining : kind === "split" ? Math.min(sum.remaining, Math.ceil(sum.total / (parts ?? 2))) : Math.min(sum.remaining, custom ?? 0);
  if (amount <= 0) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const sp = await db.sessionPayment.create({ data: { sessionId: open.id, amount, provider: tenant.paymentProvider } });
  try {
    const url = await startSessionPayment(sp, tenant, await getBaseUrl(), `/${p.data.locale}/t/${token}/bill`, { name: p.data.name || `Table ${table!.label}` });
    return NextResponse.json({ url });
  } catch {
    await db.sessionPayment.delete({ where: { id: sp.id } });
    return NextResponse.json({ error: "payment" }, { status: 503 });
  }
}
