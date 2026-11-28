"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Price } from "./Price";
import { useStore } from "./StoreProvider";

interface Summary {
  total: number;
  paid: number;
  remaining: number;
  billRequested: boolean;
  orders: { id: string; number: number; status: string; items: { name: string; quantity: number; lineTotal: number; spice: string | null; note: string | null }[] }[];
}

/** The running table bill — pay it all, or split it equally and each guest pays from their own phone. */
export function TableBill({ token, label }: { token: string; label: string }) {
  const { dict, locale } = useStore();
  const d = dict as unknown as Record<string, string>;
  const [data, setData] = useState<{ session: Summary | null; onlinePayment: boolean } | null>(null);
  const [parts, setParts] = useState(2);
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/v1/table/${token}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, [token]);
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  async function pay(kind: "full" | "split") {
    setBusy(true);
    const r = await fetch(`/api/v1/table/${token}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, kind, parts: kind === "split" ? parts : undefined }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.url) window.location.href = j.url;
    else setBusy(false);
  }
  async function requestBill() {
    await fetch(`/api/v1/table/${token}/call`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "bill" }) });
    setRequested(true);
  }

  const s = data?.session;
  const share = s ? Math.min(s.remaining, Math.ceil(s.total / parts)) : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <p className="eyebrow">{dict.tableBill}</p>
        <h1 className="mt-4 font-display text-6xl">{dict.table} {label}</h1>
      </div>

      {!s || s.orders.length === 0 ? (
        <div className="mt-14 text-center">
          <p className="text-muted">{dict.emptyCart}</p>
          <Link href={`/${locale}/menu`} className="btn btn-primary mt-6">{dict.viewMenu}</Link>
        </div>
      ) : (
        <>
          <div className="card mt-12 space-y-5 p-6">
            {s.orders.map((o) => (
              <div key={o.id} className="space-y-2 text-sm">
                <p className="flex justify-between text-xs text-muted">
                  <span>{dict.orderNo} #{o.number}</span>
                  <span>{d[`st_${o.status}`]}</span>
                </p>
                {o.items.map((i, k) => (
                  <div key={k} className="flex justify-between gap-4">
                    <span>
                      <span className="text-muted">{i.quantity}×</span> {i.name}
                      {(i.spice || i.note) && (
                        <span className="block text-xs text-muted">
                          {i.spice && d[`spice_${i.spice}`]} {i.note && `· “${i.note}”`}
                        </span>
                      )}
                    </span>
                    <Price value={i.lineTotal} />
                  </div>
                ))}
              </div>
            ))}
            <div className="gold-rule" />
            <div className="flex justify-between text-lg font-semibold"><span>{dict.total}</span><Price value={s.total} /></div>
            {s.paid > 0 && <div className="flex justify-between text-sm text-emerald-400"><span>{dict.paid}</span><Price value={s.paid} /></div>}
            <div className="flex justify-between text-xl font-semibold text-primary"><span>{dict.remaining}</span><Price value={s.remaining} /></div>
          </div>

          {s.remaining === 0 ? (
            <p className="mt-10 text-center font-display text-3xl text-primary">{dict.billSettled}</p>
          ) : (
            <div className="mt-8 space-y-4">
              {data?.onlinePayment && (
                <>
                  <button disabled={busy} onClick={() => pay("full")} className="btn btn-primary w-full justify-between">
                    <span>{dict.payFull}</span>
                    <Price value={s.remaining} />
                  </button>
                  <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-sm">{dict.splitBill}</span>
                      <div className="inline-flex items-center rounded-full border border-ink/15">
                        <button className="size-9" onClick={() => setParts((p) => Math.max(2, p - 1))}>−</button>
                        <span className="w-6 text-center tabular-nums">{parts}</span>
                        <button className="size-9" onClick={() => setParts((p) => Math.min(20, p + 1))}>+</button>
                      </div>
                      <span className="text-sm text-muted">{dict.people}</span>
                    </div>
                    <button disabled={busy} onClick={() => pay("split")} className="btn btn-ghost !py-2.5">
                      {dict.payMyShare} · <Price value={share} />
                    </button>
                  </div>
                </>
              )}
              <button onClick={requestBill} disabled={requested || s.billRequested} className="btn btn-ghost w-full">
                {requested || s.billRequested ? dict.billRequested : `🧾 ${dict.requestBill}`}
              </button>
              <Link href={`/${locale}/menu`} className="block text-center text-sm text-muted hover:text-primary">+ {dict.orderMore}</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
