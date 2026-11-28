import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { loadAnalytics } from "@/lib/analytics-data";
import { fractionDigits } from "@/lib/money";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
};

/** CSV export (opens in Excel / Google Sheets): daily sales + per-dish performance. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin || admin.user.role === "STAFF") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const { range, data } = await loadAnalytics(admin.tenant, sp, admin.user.branchId);
  const d = 10 ** fractionDigits(admin.tenant.currency);
  const m = (v: number) => (v / d).toFixed(fractionDigits(admin.tenant.currency));

  const rows: unknown[][] = [
    [`${admin.tenant.name} — sales report`, `${range.from} to ${range.to}`, admin.tenant.currency],
    [],
    ["Date", "Orders", "Revenue"],
    ...data.daily.map((x) => [x.date, x.orders, m(x.revenue)]),
    [],
    ["Dish", "Category", "Units sold", "Revenue", "Units (previous period)", "Growth %", "Avg rating", "Ratings", "Margin per unit", "Menu class"],
    ...[...data.items]
      .sort((a, b) => b.revenue - a.revenue)
      .map((i) => [i.name, i.category, i.qty, m(i.revenue), i.prevQty, i.growth == null ? "" : Math.round(i.growth * 100), i.avgRating?.toFixed(2) ?? "", i.ratingCount, i.margin == null ? "" : m(i.margin), i.me ?? ""]),
  ];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${admin.tenant.slug}-sales-${range.from}-to-${range.to}.csv"`,
    },
  });
}
