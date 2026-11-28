import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TableBill } from "@/components/store/TableBill";
import { db } from "@/lib/db";
import { settleRef } from "@/lib/payments";
import { getTableByToken } from "@/lib/tables";
import { getTenant } from "@/lib/tenant";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function BillPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { token } = await params;
  const { paid } = await searchParams;
  const tenant = await getTenant();
  const table = await getTableByToken(tenant.id, token);
  if (!table) notFound();
  // Back from the gateway: confirm this share with the provider right away.
  if (paid) {
    const sp = await db.sessionPayment.findFirst({ where: { id: paid, session: { tableId: table.id } } });
    if (sp?.ref && sp.status !== "PAID") await settleRef(tenant.id, sp.ref, sp.provider);
  }
  return (
    <div className="container-x pt-36">
      <TableBill token={token} label={table.label} />
    </div>
  );
}
