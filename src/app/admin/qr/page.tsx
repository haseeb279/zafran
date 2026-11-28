import QRCode from "qrcode";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { getBaseUrl } from "@/lib/tenant";
import type { L } from "@/lib/types";
import { PrintButton } from "./PrintButton";

/** Printable A4 sheet of table tent cards — one QR per table. */
export default async function QrSheet({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const { tenant, user } = await requireAdmin();
  const { branch } = await searchParams;
  const branchId = user.branchId ?? branch;
  const tables = await db.diningTable.findMany({ where: { tenantId: tenant.id, active: true, ...(branchId ? { branchId } : {}) }, include: { branch: true }, orderBy: { createdAt: "asc" } });
  const base = await getBaseUrl();
  const cards = await Promise.all(
    tables.map(async (t) => ({
      id: t.id,
      label: t.label,
      branch: tr(t.branch.name as L, tenant.defaultLocale),
      svg: await QRCode.toString(`${base}/${tenant.defaultLocale}/t/${t.token}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } }),
    })),
  );

  return (
    <div className="bg-white p-8 text-stone-900 print:p-0">
      <style>{`@page{size:A4;margin:12mm}@media print{.no-print{display:none}}`}</style>
      <div className="no-print mb-6 flex items-center justify-between">
        <p className="text-sm text-stone-500">{cards.length} cards · cut along the light borders and fold or frame.</p>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 gap-6 print:gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.id} className="flex break-inside-avoid flex-col items-center rounded-2xl border border-stone-200 p-6 text-center">
            <p className="font-serif text-xl">{tenant.name}</p>
            <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500">Scan to order · امسح للطلب</p>
            <div className="my-4 w-40" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="text-xs uppercase tracking-widest text-stone-500">Table · طاولة</p>
            <p className="font-serif text-5xl">{c.label}</p>
            {cards.some((x) => x.branch !== c.branch) && <p className="mt-1 text-xs text-stone-400">{c.branch}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
