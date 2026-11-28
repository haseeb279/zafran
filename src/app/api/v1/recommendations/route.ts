import { NextResponse } from "next/server";
import { getItemsByIds } from "@/lib/menu";
import { recommendFor } from "@/lib/recommend";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** GET /api/v1/recommendations?ids=a,b,c → up to 4 "goes well with" dishes */
export async function GET(req: Request) {
  const tenant = await getTenant();
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 30);
  const recIds = await recommendFor(tenant.id, ids);
  const items = (await getItemsByIds(tenant.id, recIds, tenant.timezone)).filter((i) => i.categoryOpen).slice(0, 4);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, max-age=60" } });
}
