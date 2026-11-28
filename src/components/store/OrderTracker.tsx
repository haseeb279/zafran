"use client";

import { useEffect, useState } from "react";
import { useCart } from "./cart";
import { Price } from "./Price";
import { useStore } from "./StoreProvider";

import type { OrderView } from "@/lib/orders";
import Link from "next/link";
import { RateOrder } from "./RateOrder";

const FLOW = ["RECEIVED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "COMPLETED"];

export function OrderTracker({ initial, cancelled }: { initial: OrderView; cancelled?: boolean }) {
  const { dict, settings, locale } = useStore();
  const table = useCart((s) => s.table);
  const clear = useCart((s) => s.clear);
  const [o, setO] = useState(initial);
  const [retrying, setRetrying] = useState(false);
  const d = dict as unknown as Record<string, string>;

  useEffect(() => {
    if (["COMPLETED", "CANCELLED"].includes(o.status)) return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/v1/orders/${o.id}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok) setO(await r.json());
    }, o.status === "PENDING_PAYMENT" ? 3000 : 10000);
    return () => clearInterval(t);
  }, [o.id, o.status]);

  useEffect(() => {
    if (o.paymentStatus === "PAID") {
      const flag = `zf-cleared-${o.id}`;
      if (!localStorage.getItem(flag)) {
        clear();
        localStorage.setItem(flag, "1");
      }
    }
  }, [o.paymentStatus, o.id, clear]);

  const steps = FLOW.filter((s) => s !== "OUT_FOR_DELIVERY" || o.mode === "DELIVERY");
  const idx = steps.indexOf(o.status);
  const pending = o.status === "PENDING_PAYMENT";

  async function retry() {
    setRetrying(true);
    const r = await fetch(`/api/v1/orders/${o.id}/pay`, { method: "POST" });
    const data = await r.json().catch(() => ({}));
    if (data.url) window.location.href = data.url;
    else setRetrying(false);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <p className="eyebrow">{dict.orderNo} #{o.number}</p>
        <h1 className="mt-4 font-display text-5xl md:text-6xl">{pending ? dict.awaitingPayment : dict.thankYou}</h1>
        {!pending && o.status !== "CANCELLED" && <p className="mt-3 text-muted">{o.paymentMethod === "TAB" ? dict.addedToBill : dict.orderReceived}</p>}
        {o.tableLabel && <p className="mt-2 text-sm text-primary">{dict.table} {o.tableLabel}</p>}
      </div>

      {pending && (cancelled || o.paymentStatus === "FAILED") && (
        <div className="card mt-10 p-6 text-center">
          <p className="text-muted">{dict.paymentIncomplete}</p>
          <button onClick={retry} disabled={retrying} className="btn btn-primary mt-4">{retrying ? dict.processing : dict.retryPayment}</button>
        </div>
      )}

      {!pending && o.status !== "CANCELLED" && (
        <ol className="mt-14 grid gap-3" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => (
            <li key={s} className="text-center">
              <div className={`h-1 rounded-full transition-all duration-700 ${i <= idx ? "bg-primary" : "bg-ink/10"}`} />
              <p className={`mt-3 text-xs ${i === idx ? "font-semibold text-primary" : i < idx ? "text-ink" : "text-muted"}`}>{d[`st_${s}`]}</p>
            </li>
          ))}
        </ol>
      )}
      {o.status === "CANCELLED" && <p className="mt-10 text-center text-red-400">{dict.st_CANCELLED}</p>}
      {["RECEIVED", "PREPARING"].includes(o.status) && (
        <p className="mt-6 text-center text-sm text-muted">{dict.estimated}: ~{settings.prepMinutes} {dict.minutes}</p>
      )}

      <div className="card mt-12 space-y-3 p-6 text-sm">
        {o.items.map((i, k) => (
          <div key={k} className="flex justify-between gap-4">
            <span>
              <span className="text-muted">{i.quantity}×</span> {i.name}
              {(i.options.length > 0 || i.spice || i.note) && (
                <span className="block text-xs text-muted">
                  {[...i.options, i.spice && d[`spice_${i.spice}`], i.note && `“${i.note}”`].filter(Boolean).join(" · ")}
                </span>
              )}
            </span>
            <Price value={i.lineTotal} />
          </div>
        ))}
        <div className="gold-rule my-2" />
        {o.discount > 0 && <div className="flex justify-between text-emerald-400"><span>{dict.discount}</span><span>−<Price value={o.discount} /></span></div>}
        {o.deliveryFee > 0 && <div className="flex justify-between text-muted"><span>{dict.delivery}</span><Price value={o.deliveryFee} /></div>}
        {o.tax > 0 && <div className="flex justify-between text-muted"><span>{settings.taxInclusive ? dict.taxIncluded : dict.tax}</span><Price value={o.tax} /></div>}
        <div className="flex justify-between text-lg font-semibold"><span>{dict.total}</span><Price value={o.total} className="text-primary" /></div>
      </div>

      {o.tableLabel && table?.token && o.status !== "CANCELLED" && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/${locale}/menu`} className="btn btn-ghost">+ {dict.orderMore}</Link>
          <Link href={`/${locale}/t/${table.token}/bill`} className="btn btn-ghost">🧾 {dict.viewBill}</Link>
        </div>
      )}
      {["COMPLETED", "READY"].includes(o.status) && !o.rated && <RateOrder orderId={o.id} items={o.items.map((i) => ({ id: i.id, name: i.name }))} />}
    </div>
  );
}
