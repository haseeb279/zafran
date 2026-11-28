"use client";

/**
 * Lightweight SVG charts for the analytics page (no chart library).
 * Palette: validated reference categorical slots; sequential = one blue hue light→dark.
 * Text always uses text inks, never series colours. Every mark has a hover tooltip.
 */
import { useState } from "react";
import { formatMoney } from "@/lib/money";

const useFmt = (currency: string) => (n: number) => formatMoney(Math.round(n), currency);

const BLUE = "#257de0";
const SERIES = ["#257de0", "#f47230", "#00b894"]; // slots 1–3 (validated all-pairs)

function Tip({ x, y, children }: { x: string; y: string; children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg" style={{ left: x, top: `calc(${y} - 8px)` }}>
      {children}
    </div>
  );
}

/** Daily revenue — one series, bars with rounded data-ends anchored to the baseline. */
export function DailyBars({ data, currency }: { data: { date: string; revenue: number; orders: number }[]; currency: string }) {
  const fmt = useFmt(currency);
  const [hover, setHover] = useState<number | null>(null);
  const W = 900, H = 240, pad = { l: 8, r: 8, t: 12, b: 26 };
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const bw = (W - pad.l - pad.r) / Math.max(1, data.length);
  const gap = Math.min(2, bw * 0.25) + (bw > 10 ? 2 : 0);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0.5, 1].map((f) => max * f);
  const labelEvery = Math.ceil(data.length / 8);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Daily revenue">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e7e5e4" strokeDasharray="2 4" />
            <text x={W - pad.r} y={y(t) - 4} textAnchor="end" className="fill-stone-400 text-[10px]">{fmt(t)}</text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="#d6d3d1" />
        {data.map((d, i) => {
          const x = pad.l + i * bw + gap / 2;
          const h = H - pad.b - y(d.revenue);
          const w = Math.max(1, bw - gap);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
              {d.revenue > 0 && <path d={roundedTop(x, H - pad.b, w, h, Math.min(4, w / 2))} fill={BLUE} opacity={hover == null || hover === i ? 1 : 0.45} />}
              {i % labelEvery === 0 && (
                <text x={x + w / 2} y={H - 8} textAnchor="middle" className="fill-stone-400 text-[10px]">{d.date.slice(5)}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <Tip x={`${((hover + 0.5) / data.length) * 100}%`} y="0px">
          <b>{data[hover].date}</b> · {fmt(data[hover].revenue)} · {data[hover].orders} orders
        </Tip>
      )}
    </div>
  );
}

function roundedTop(x: number, base: number, w: number, h: number, r: number) {
  if (h <= r) return `M${x},${base}h${w}v${-h}h${-w}z`;
  return `M${x},${base}V${base - h + r}Q${x},${base - h} ${x + r},${base - h}H${x + w - r}Q${x + w},${base - h} ${x + w},${base - h + r}V${base}Z`;
}

/** Busy hours — weekday × hour, sequential single-hue ramp. */
export function Heatmap({ heat }: { heat: number[][] }) {
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null);
  const max = Math.max(1, ...heat.flat());
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const shade = (v: number) => (v === 0 ? "#f5f5f4" : `color-mix(in oklab, ${BLUE} ${Math.round(15 + (v / max) * 85)}%, white)`);
  return (
    <div className="relative overflow-x-auto">
      <div className="grid min-w-[640px] gap-[2px]" style={{ gridTemplateColumns: `36px repeat(24, minmax(0, 1fr))` }}>
        <span />
        {hours.map((h) => (
          <span key={h} className="text-center text-[9px] text-stone-400">{h % 3 === 0 ? h : ""}</span>
        ))}
        {days.map((d, di) => (
          <div key={d} className="contents">
            <span className="text-[11px] leading-5 text-stone-500">{d}</span>
            {hours.map((h) => (
              <span
                key={h}
                onMouseEnter={() => setHover({ d: di, h })}
                onMouseLeave={() => setHover(null)}
                className="h-5 rounded-[3px] outline-stone-900 hover:outline-2"
                style={{ background: shade(heat[di][h]) }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-500">
        <span>Fewer</span>
        {[0.15, 0.35, 0.55, 0.75, 1].map((f) => (
          <span key={f} className="h-3 w-6 rounded-sm" style={{ background: `color-mix(in oklab, ${BLUE} ${Math.round(15 + f * 85)}%, white)` }} />
        ))}
        <span>More orders</span>
        {hover && (
          <span className="ms-auto font-medium text-stone-700">
            {days[hover.d]} {String(hover.h).padStart(2, "0")}:00 — {heat[hover.d][hover.h]} orders
          </span>
        )}
      </div>
    </div>
  );
}

/** Service mix — one stacked bar, ≤3 slots, legend + direct labels. */
export function ModeSplit({ modes, currency }: { modes: { mode: string; orders: number; revenue: number }[]; currency: string }) {
  const fmt = useFmt(currency);
  const total = modes.reduce((a, m) => a + m.revenue, 0) || 1;
  const names: Record<string, string> = { DELIVERY: "Delivery", PICKUP: "Pickup", DINE_IN: "Dine-in" };
  const order = ["DINE_IN", "DELIVERY", "PICKUP"];
  const sorted = order.map((k) => modes.find((m) => m.mode === k)).filter(Boolean) as typeof modes;
  return (
    <div>
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-full">
        {sorted.map((m) => (
          <div key={m.mode} title={`${names[m.mode]}: ${fmt(m.revenue)} · ${m.orders} orders`} style={{ width: `${(m.revenue / total) * 100}%`, background: SERIES[order.indexOf(m.mode)] }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {sorted.map((m) => (
          <li key={m.mode} className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-sm" style={{ background: SERIES[order.indexOf(m.mode)] }} />
              {names[m.mode]}
            </span>
            <span className="tabular-nums text-stone-600">
              {Math.round((m.revenue / total) * 100)}% · {fmt(m.revenue)} · {m.orders}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Menu-engineering matrix: popularity (x) vs unit margin (y), quadrants split at the thresholds. */
export function MenuMatrix({
  points,
  xThreshold,
  yThreshold,
  currency,
}: {
  points: { name: string; qty: number; margin: number; me: string }[];
  xThreshold: number;
  yThreshold: number;
  currency: string;
}) {
  const fmt = useFmt(currency);
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 380, p = 36;
  const maxX = Math.sqrt(Math.max(xThreshold * 2, ...points.map((d) => d.qty)) * 1.08);
  const maxY = Math.max(yThreshold * 2, ...points.map((d) => d.margin)) * 1.08;
  // √ scale so a few very high-volume sides (naan, roti) don't squash every other dish into a corner
  const sx = (v: number) => p + (Math.sqrt(Math.max(0, v)) / maxX) * (W - p * 2);
  const sy = (v: number) => H - p - (v / maxY) * (H - p * 2);
  const q = [
    { label: "★ Stars", x: W - p - 6, y: p + 14, anchor: "end" },
    { label: "Puzzles", x: p + 6, y: p + 14, anchor: "start" },
    { label: "Workhorses", x: W - p - 6, y: H - p - 8, anchor: "end" },
    { label: "Dogs", x: p + 6, y: H - p - 8, anchor: "start" },
  ];
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Menu engineering matrix">
        <rect x={sx(xThreshold)} y={p} width={W - p - sx(xThreshold)} height={sy(yThreshold) - p} fill="#eff6ff" />
        <line x1={sx(xThreshold)} x2={sx(xThreshold)} y1={p} y2={H - p} stroke="#a8a29e" strokeDasharray="4 4" />
        <line x1={p} x2={W - p} y1={sy(yThreshold)} y2={sy(yThreshold)} stroke="#a8a29e" strokeDasharray="4 4" />
        <line x1={p} x2={W - p} y1={H - p} y2={H - p} stroke="#d6d3d1" />
        <line x1={p} x2={p} y1={p} y2={H - p} stroke="#d6d3d1" />
        {q.map((x) => (
          <text key={x.label} x={x.x} y={x.y} textAnchor={x.anchor as "end" | "start"} className="fill-stone-400 text-[11px] font-semibold uppercase tracking-wider">{x.label}</text>
        ))}
        <text x={W / 2} y={H - 8} textAnchor="middle" className="fill-stone-500 text-[11px]">Popularity (units sold, √ scale) →</text>
        <text x={12} y={H / 2} textAnchor="middle" transform={`rotate(-90 12 ${H / 2})`} className="fill-stone-500 text-[11px]">Profit per dish →</text>
        {points.map((d, i) => (
          <g key={d.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <circle cx={sx(d.qty)} cy={sy(d.margin)} r={14} fill="transparent" />
            <circle cx={sx(d.qty)} cy={sy(d.margin)} r={5} fill={BLUE} stroke="white" strokeWidth={2} opacity={hover == null || hover === i ? 1 : 0.4} />
          </g>
        ))}
      </svg>
      {hover != null && (
        <Tip x={`${(sx(points[hover].qty) / W) * 100}%`} y={`${(sy(points[hover].margin) / H) * 100}%`}>
          <b>{points[hover].name}</b> · {points[hover].qty} sold · {fmt(points[hover].margin)} margin
        </Tip>
      )}
    </div>
  );
}
