"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ackTableAction, updateOrderStatusAction } from "@/app/admin/actions";

export interface KdsOrder {
  id: string;
  number: number;
  status: string;
  mode: string;
  table: string | null;
  customer: string;
  notes: string | null;
  createdAt: string;
  items: { name: string; qty: number; spice: string | null; note: string | null; options: string[] }[];
}

const COLS = [
  { status: "RECEIVED", label: "New", next: "PREPARING", action: "Start" },
  { status: "PREPARING", label: "Cooking", next: "READY", action: "Ready" },
  { status: "READY", label: "Ready / pass", next: "COMPLETED", action: "Served" },
] as const;

const SPICE: Record<string, string> = { mild: "MILD", normal: "", spicy: "🌶 SPICY" };

function useNow(ms = 15000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function KitchenBoard({
  orders,
  prepMinutes,
  alerts,
  branches,
  branchId,
  title,
}: {
  orders: KdsOrder[];
  prepMinutes: number;
  alerts: { id: string; table: string; waiter: boolean; bill: boolean }[];
  branches: { id: string; name: string }[];
  branchId: string | null;
  title: string;
}) {
  const now = useNow();
  const clock = new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-4">
          <span className="font-serif text-2xl">{title}</span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-widest text-stone-300">Kitchen</span>
          {branches.length > 1 && (
            <div className="flex gap-1 text-xs">
              <Link href="/admin/kitchen" className={`rounded-full px-3 py-1 ${!branchId ? "bg-amber-500 text-stone-950" : "bg-white/5"}`}>All</Link>
              {branches.map((b) => (
                <Link key={b.id} href={`/admin/kitchen?branch=${b.id}`} className={`rounded-full px-3 py-1 ${branchId === b.id ? "bg-amber-500 text-stone-950" : "bg-white/5"}`}>{b.name}</Link>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          {alerts.map((a) => (
            <form key={a.id} action={ackTableAction} className="animate-pulse">
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="what" value={a.bill ? "bill" : "waiter"} />
              <button className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-stone-950" title="Tap to acknowledge">
                Table {a.table} · {a.bill ? "🧾 Bill" : "🛎 Waiter"}
              </button>
            </form>
          ))}
          <span className="font-mono text-2xl tabular-nums">{clock}</span>
        </div>
      </header>

      <div className="grid flex-1 gap-px bg-white/10 lg:grid-cols-3">
        {COLS.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className="flex flex-col bg-stone-950">
              <h2 className="flex items-center justify-between px-5 py-3 text-sm font-semibold uppercase tracking-widest text-stone-400">
                {col.label}
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-stone-200">{list.length}</span>
              </h2>
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {list.map((o) => {
                  const mins = Math.floor((now - new Date(o.createdAt).getTime()) / 60000);
                  const late = mins >= prepMinutes;
                  const warn = !late && mins >= prepMinutes * 0.7;
                  return (
                    <article
                      key={o.id}
                      className={`overflow-hidden rounded-2xl border-2 bg-stone-900 ${late ? "border-red-500" : warn ? "border-amber-400" : "border-white/10"}`}
                    >
                      <header className={`flex items-center justify-between px-4 py-3 ${late ? "bg-red-500/20" : warn ? "bg-amber-400/10" : "bg-white/5"}`}>
                        <div>
                          <p className="text-2xl font-bold">
                            {o.table ? `T${o.table}` : o.mode === "DELIVERY" ? "🛵" : "🛍"} <span className="text-stone-400">#{o.number}</span>
                          </p>
                          <p className="text-xs text-stone-400">{o.table ? "Dine-in" : `${o.mode.toLowerCase()} · ${o.customer}`}</p>
                        </div>
                        <span className={`font-mono text-2xl tabular-nums ${late ? "text-red-400" : warn ? "text-amber-300" : "text-stone-300"}`}>{mins}′</span>
                      </header>
                      <ul className="space-y-2.5 px-4 py-4">
                        {o.items.map((i, k) => (
                          <li key={k} className="text-lg leading-snug">
                            <span className="me-2 inline-grid min-w-8 place-items-center rounded-md bg-white/10 px-1.5 font-bold">{i.qty}</span>
                            {i.name}
                            {i.spice && SPICE[i.spice] && (
                              <span className={`ms-2 rounded px-1.5 py-0.5 text-xs font-bold ${i.spice === "spicy" ? "bg-red-500 text-white" : "bg-sky-500/80 text-white"}`}>{SPICE[i.spice]}</span>
                            )}
                            {i.options.length > 0 && <span className="block ps-10 text-sm text-stone-400">{i.options.join(" · ")}</span>}
                            {i.note && <span className="mt-1 block ps-10 text-sm font-semibold text-amber-300">➜ {i.note}</span>}
                          </li>
                        ))}
                      </ul>
                      {o.notes && <p className="mx-4 mb-4 rounded-lg bg-amber-400/10 p-2.5 text-sm text-amber-200">“{o.notes}”</p>}
                      <form action={updateOrderStatusAction} className="border-t border-white/10">
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="status" value={col.status === "READY" && o.mode === "DELIVERY" ? "OUT_FOR_DELIVERY" : col.next} />
                        <button className="w-full py-4 text-lg font-bold text-amber-400 transition hover:bg-amber-400 hover:text-stone-950 active:scale-[0.99]">
                          {col.status === "READY" && o.mode === "DELIVERY" ? "Send out" : col.action} →
                        </button>
                      </form>
                    </article>
                  );
                })}
                {list.length === 0 && <p className="pt-10 text-center text-sm text-stone-600">—</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
