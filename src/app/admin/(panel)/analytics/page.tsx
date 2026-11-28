import Link from "next/link";
import { DailyBars, Heatmap, MenuMatrix, ModeSplit } from "@/components/admin/Charts";
import { Card, PageHeader, inputCls } from "@/components/admin/ui";
import { rankings, type ItemStat } from "@/lib/analytics";
import { PRESETS, loadAnalytics } from "@/lib/analytics-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { L } from "@/lib/types";

type SP = { range?: string; from?: string; to?: string; branch?: string };

function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev) return <span className="text-xs text-stone-400">no prior data</span>;
  const pct = ((cur - prev) / prev) * 100;
  const up = pct >= 0;
  return (
    <span className={`text-xs font-medium ${up ? "text-emerald-700" : "text-red-600"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}% <span className="font-normal text-stone-400">vs previous</span>
    </span>
  );
}

const ME_LABEL: Record<string, { label: string; tone: string; tip: string }> = {
  star: { label: "★ Star", tone: "bg-emerald-100 text-emerald-800", tip: "Popular & profitable — keep it prominent, protect quality" },
  plowhorse: { label: "Workhorse", tone: "bg-sky-100 text-sky-800", tip: "Popular, low margin — nudge price up or trim portion cost" },
  puzzle: { label: "Puzzle", tone: "bg-amber-100 text-amber-800", tip: "Profitable but rarely ordered — promote, rename, move up the menu" },
  dog: { label: "Dog", tone: "bg-stone-200 text-stone-700", tip: "Neither — rework or remove" },
};

export default async function Analytics({ searchParams }: { searchParams: Promise<SP> }) {
  const { tenant, user } = await requireAdmin(["OWNER", "MANAGER"]);
  const sp = await searchParams;
  const [{ range, data, branchId }, branches] = await Promise.all([
    loadAnalytics(tenant, sp, user.branchId),
    db.branch.findMany({ where: { tenantId: tenant.id }, orderBy: { sort: "asc" } }),
  ]);
  const money = (v: number) => formatMoney(Math.round(v), tenant.currency);
  const r = rankings(data.items);
  const q = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ range: range.key === "custom" ? undefined : range.key, from: range.key === "custom" ? range.from : undefined, to: range.key === "custom" ? range.to : undefined, branch: branchId ?? undefined, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/analytics?${p}`;
  };
  const k = data.kpi;
  const matrix = data.items.filter((i) => i.me && i.margin != null).map((i) => ({ name: i.name, qty: i.qty, margin: i.margin!, me: i.me! }));
  const costedQty = matrix.reduce((a, b) => a + b.qty, 0);

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle={`${range.from} → ${range.to} · compared with ${range.prevFrom} → ${range.prevTo}`}
        actions={
          <a href={`/admin/analytics/export?${new URLSearchParams({ from: range.from, to: range.to, ...(branchId ? { branch: branchId } : {}) })}`} className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-stone-50">
            ⇩ Export CSV (Excel)
          </a>
        }
      />

      {/* Filters — one row */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <Link key={p.key} href={q({ range: p.key, from: undefined, to: undefined })} className={`rounded-full px-3.5 py-1.5 text-sm ${range.key === p.key ? "bg-stone-900 text-white" : "bg-white text-stone-600 hover:bg-stone-50"}`}>
            {p.label}
          </Link>
        ))}
        <form className="flex items-center gap-2" action="/admin/analytics">
          <input type="date" name="from" defaultValue={range.from} className={`${inputCls} !w-auto !py-1.5`} />
          <span className="text-stone-400">→</span>
          <input type="date" name="to" defaultValue={range.to} className={`${inputCls} !w-auto !py-1.5`} />
          {branchId && <input type="hidden" name="branch" value={branchId} />}
          <button className="rounded-full bg-white px-3.5 py-1.5 text-sm hover:bg-stone-50">Apply</button>
        </form>
        {branches.length > 1 && !user.branchId && (
          <div className="ms-auto flex gap-1">
            <Link href={q({ branch: undefined })} className={`rounded-full px-3 py-1.5 text-xs ${!branchId ? "bg-amber-600 text-white" : "bg-white"}`}>All branches</Link>
            {branches.map((b) => (
              <Link key={b.id} href={q({ branch: b.id })} className={`rounded-full px-3 py-1.5 text-xs ${branchId === b.id ? "bg-amber-600 text-white" : "bg-white"}`}>{tr(b.name as L, "en")}</Link>
            ))}
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Revenue", value: money(k.revenue), d: <Delta cur={k.revenue} prev={data.prev.revenue} /> },
          { label: "Orders", value: k.orders.toLocaleString(), d: <Delta cur={k.orders} prev={data.prev.orders} /> },
          { label: "Average order", value: money(k.avgTicket), d: <Delta cur={k.avgTicket} prev={data.prev.avgTicket} /> },
          { label: "Dishes sold", value: k.itemsSold.toLocaleString(), d: <Delta cur={k.itemsSold} prev={data.prev.itemsSold} /> },
          { label: "Guest rating", value: k.avgRating ? `★ ${k.avgRating.toFixed(2)}` : "—", d: <span className="text-xs text-stone-400">from completed orders</span> },
          { label: "Discounts given", value: money(k.discounts), d: <span className="text-xs text-stone-400">promos + points</span> },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-medium text-stone-500">{s.label}</p>
            <p className="mt-2 font-serif text-2xl tabular-nums">{s.value}</p>
            <div className="mt-1">{s.d}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Revenue by day">
          <DailyBars data={data.daily} currency={tenant.currency} />
        </Card>
        <Card title="Service mix" description="Share of revenue">
          {data.modes.length ? <ModeSplit modes={data.modes} currency={tenant.currency} /> : <p className="text-sm text-stone-500">No orders in this period.</p>}
        </Card>
      </div>

      <Card title="Busiest hours" description="Orders by weekday and hour — use it to plan staffing and prep" className="mt-6">
        <Heatmap heat={data.heat} />
      </Card>

      {/* Rankings */}
      <h2 className="mb-4 mt-10 font-serif text-2xl">Rankings</h2>
      <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
        <RankCard title="🏆 Most ordered" note="by units sold" rows={r.mostOrdered} value={(i) => `${i.qty} sold`} />
        <RankCard title="💰 Top earners" note="by revenue" rows={r.topRevenue} value={(i) => money(i.revenue)} />
        <RankCard title="★ Highly rated" note="min. 3 ratings" rows={r.highlyRated} value={(i) => `★ ${i.avgRating!.toFixed(2)} (${i.ratingCount})`} empty="Ratings appear once guests rate completed orders." />
        <RankCard title="📈 Trending" note="growth vs previous period" rows={r.trending} value={(i) => `+${Math.round(i.growth! * 100)}%`} empty="Nothing grew vs the previous period." />
        <RankCard title="🐢 Slow movers" note="in stock, fewest sold" rows={r.slowMovers} value={(i) => `${i.qty} sold`} />
        <RankCard title="🤝 Order reach" note="share of orders containing it" rows={[...data.items].sort((a, b) => b.orders - a.orders).slice(0, 8)} value={(i) => `${k.orders ? Math.round((i.orders / k.orders) * 100) : 0}%`} />
      </div>

      {/* Menu engineering */}
      <h2 className="mb-1 mt-10 font-serif text-2xl">Menu engineering</h2>
      <p className="mb-4 text-sm text-stone-500">Each dish placed by popularity and profit per plate. Add a food cost on each dish (Menu → Edit) to include it.</p>
      {data.me && matrix.length >= 2 ? (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
          <Card>
            <MenuMatrix points={matrix} xThreshold={data.me.popularityThreshold * costedQty} yThreshold={data.me.avgMargin} currency={tenant.currency} />
          </Card>
          <Card>
            <div className="max-h-[420px] divide-y divide-stone-100 overflow-y-auto">
              {[...matrix].sort((a, b) => ["star", "puzzle", "plowhorse", "dog"].indexOf(a.me) - ["star", "puzzle", "plowhorse", "dog"].indexOf(b.me) || b.qty - a.qty).map((m) => (
                <div key={m.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate">{m.name}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${ME_LABEL[m.me].tone}`} title={ME_LABEL[m.me].tip}>{ME_LABEL[m.me].label}</span>
                </div>
              ))}
            </div>
            <ul className="space-y-1 border-t border-stone-100 pt-4 text-xs text-stone-500">
              {Object.values(ME_LABEL).map((x) => <li key={x.label}><b className="text-stone-700">{x.label}:</b> {x.tip}</li>)}
            </ul>
          </Card>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">Add food costs to at least two dishes to unlock the matrix.</p>
      )}

      {/* Full table */}
      <Card title="All dishes" className="mt-10">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-start text-xs text-stone-500">
              <tr className="border-b border-stone-200">
                {["Dish", "Category", "Sold", "Revenue", "Prev.", "Growth", "Rating", "Margin/unit", "Class"].map((h) => (
                  <th key={h} className="px-2 py-2 text-start font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[...data.items].sort((a, b) => b.revenue - a.revenue).map((i) => (
                <tr key={i.id}>
                  <td className="px-2 py-2 font-medium">{i.name}</td>
                  <td className="px-2 py-2 text-stone-500">{i.category}</td>
                  <td className="px-2 py-2 tabular-nums">{i.qty}</td>
                  <td className="px-2 py-2 tabular-nums">{money(i.revenue)}</td>
                  <td className="px-2 py-2 tabular-nums text-stone-500">{i.prevQty}</td>
                  <td className={`px-2 py-2 tabular-nums ${i.growth == null ? "text-stone-400" : i.growth >= 0 ? "text-emerald-700" : "text-red-600"}`}>{i.growth == null ? "—" : `${i.growth >= 0 ? "+" : ""}${Math.round(i.growth * 100)}%`}</td>
                  <td className="px-2 py-2 tabular-nums">{i.avgRating ? `★ ${i.avgRating.toFixed(1)}` : "—"}</td>
                  <td className="px-2 py-2 tabular-nums">{i.margin != null ? money(i.margin) : "—"}</td>
                  <td className="px-2 py-2">{i.me ? <span className={`rounded-full px-2 py-0.5 text-xs ${ME_LABEL[i.me].tone}`}>{ME_LABEL[i.me].label}</span> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function RankCard({ title, note, rows, value, empty = "No sales in this period." }: { title: string; note: string; rows: ItemStat[]; value: (i: ItemStat) => string; empty?: string }) {
  return (
    <Card title={title} description={note}>
      {rows.length === 0 ? (
        <p className="text-sm text-stone-500">{empty}</p>
      ) : (
        <ol className="space-y-2.5">
          {rows.map((i, n) => (
            <li key={i.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-3">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${n === 0 ? "bg-amber-500 text-white" : n < 3 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-500"}`}>{n + 1}</span>
                <span className="truncate">{i.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-stone-600">{value(i)}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
