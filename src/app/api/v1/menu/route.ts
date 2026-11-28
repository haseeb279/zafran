import { NextResponse } from "next/server";
import { getBranches } from "@/lib/branch";
import { getMenu } from "@/lib/menu";
import { getActiveProvider } from "@/lib/payments";
import { getTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * Public API consumed by the future iOS/Android app (and any kiosk/POS integration).
 * Brand, content, ordering rules, branches and the full localised menu in one call.
 */
export async function GET() {
  const t = await getTenant();
  const [menu, online, branches] = await Promise.all([getMenu(t.id, t.timezone), getActiveProvider(t), getBranches(t.id)]);
  const { notify: _n, ...publicSettings } = t.settings;
  return NextResponse.json(
    {
      tenant: {
        id: t.id,
        slug: t.slug,
        name: t.name,
        currency: t.currency,
        timezone: t.timezone,
        locales: t.locales,
        defaultLocale: t.defaultLocale,
        theme: t.theme,
        content: t.content,
        settings: publicSettings,
        onlinePayment: Boolean(online),
      },
      branches,
      menu,
    },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
