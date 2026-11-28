import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { getActiveProvider } from "@/lib/payments";
import { getTableByToken, sessionSummary } from "@/lib/tables";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Table context for the guest's phone: label, branch, and the running bill if one is open. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const tenant = await getTenant();
  const table = await getTableByToken(tenant.id, token);
  if (!table) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const open = await db.tableSession.findFirst({ where: { tableId: table.id, status: "OPEN" } });
  return NextResponse.json(
    {
      token,
      label: table.label,
      branchId: table.branchId,
      branchName: tr(table.branch.name, tenant.defaultLocale),
      payAtEnd: tenant.settings.dineInPayment === "end",
      onlinePayment: Boolean(await getActiveProvider(tenant)),
      session: open ? await sessionSummary(open.id) : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
