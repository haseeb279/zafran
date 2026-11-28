import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetTable } from "@/components/store/SetTable";
import { getDict } from "@/lib/dictionaries";
import { getTableByToken } from "@/lib/tables";
import { getTenant } from "@/lib/tenant";
import type { Locale } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function TableLanding({ params }: { params: Promise<{ locale: Locale; token: string }> }) {
  const { locale, token } = await params;
  const tenant = await getTenant();
  const table = await getTableByToken(tenant.id, token);
  if (!table) notFound();
  const dict = getDict(locale);
  return (
    <div className="container-x grid min-h-[70vh] place-items-center pt-32 text-center">
      <div>
        <p className="eyebrow">{dict.yourTable}</p>
        <p className="mt-4 font-display text-8xl text-primary">{table.label}</p>
        <SetTable token={token} label={table.label} branchId={table.branchId} to={`/${locale}/menu`} />
      </div>
    </div>
  );
}
