"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import { fractionDigits } from "@/lib/money";
import { computeTotals } from "@/lib/pricing";
import type { Mode } from "@/lib/types";
import { BranchSelect } from "./BranchSelect";
import { activeTable, cartSubtotal, useCart } from "./cart";
import { Price } from "./Price";
import { useHydrated, useStore } from "./StoreProvider";

type Promo = { code: string; discount: number; freeDelivery: boolean };

export function CheckoutForm() {
  const { dict, locale, settings, onlinePayment, branches, otpAvailable, currency } = useStore();
  const d = dict as unknown as Record<string, string>;
  const { lines, clear, branchId, table: rawTable } = useCart();
  const table = activeTable(rawTable);
  const hydrated = useHydrated();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(settings.modes[0] ?? "pickup");
  const payAtEnd = settings.dineInPayment === "end";
  const [pay, setPay] = useState<"online" | "cash" | "tab">(onlinePayment ? "online" : "cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState("");

  // Promo
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<Promo | null>(null);
  const [promoErr, setPromoErr] = useState<string | null>(null);
  // Loyalty
  const [loyaltyStep, setLoyaltyStep] = useState<"idle" | "sent" | "ready">("idle");
  const [otp, setOtp] = useState("");
  const [points, setPoints] = useState<{ usable: number; value: number; balance: number } | null>(null);
  const [usePts, setUsePts] = useState(false);

  useEffect(() => {
    if (table) setMode("dine_in");
  }, [table]);
  const dineIn = mode === "dine_in";
  useEffect(() => {
    if (dineIn && table && payAtEnd) setPay("tab");
    else if (pay === "tab") setPay(onlinePayment ? "online" : "cash");
  }, [dineIn, table, payAtEnd, onlinePayment, pay]);

  if (!hydrated) return <div className="h-96" />;
  if (lines.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-muted">{dict.emptyCart}</p>
        <Link href={`/${locale}/menu`} className="btn btn-primary mt-8">{dict.viewMenu}</Link>
      </div>
    );
  }

  const subtotal = cartSubtotal(lines);
  const discount = (promo?.discount ?? 0) + (usePts && points ? points.value : 0);
  const t = computeTotals(subtotal, settings, mode, { discount, freeDelivery: promo?.freeDelivery });
  const earn = settings.loyalty.enabled ? Math.floor((t.total / 10 ** fractionDigits(currency)) * settings.loyalty.pointsPerUnit) : 0;
  const needsMin = !dineIn && subtotal < settings.minOrder;

  async function applyPromo() {
    setPromoErr(null);
    const r = await fetch("/api/v1/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal, phone: phone || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setPromo(j);
    else {
      setPromo(null);
      setPromoErr(d[`err_${j.error}`] ?? dict.err_promo_invalid);
    }
  }
  async function sendCode() {
    if (phone.length < 6) return setError(dict.err_invalid);
    await fetch("/api/v1/loyalty/otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
    setLoyaltyStep("sent");
  }
  async function verify() {
    const r = await fetch("/api/v1/loyalty/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, otp, subtotal: subtotal - (promo?.discount ?? 0) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      setPoints(j);
      setLoyaltyStep("ready");
      setUsePts(j.usable > 0);
    } else setError(dict.err_otp);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/v1/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale,
        mode,
        payment: pay,
        branchId: branchId ?? undefined,
        tableToken: dineIn && table ? table.token : undefined,
        tableLabel: dineIn && !table ? fd.get("table") || undefined : undefined,
        customer: {
          name: fd.get("name"),
          phone,
          email: fd.get("email") || undefined,
          address: fd.get("address") || undefined,
          notes: fd.get("notes") || undefined,
        },
        lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, optionIds: l.options.map((o) => o.optionId), spice: l.spice, note: l.note })),
        promoCode: promo?.code,
        redeem: usePts && points?.usable ? { points: points.usable, otp } : undefined,
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) {
      setBusy(false);
      setError(d[`err_${data.error}`] ?? dict.err_invalid);
      return;
    }
    if (pay !== "online") clear();
    if (data.redirect.startsWith("http")) window.location.href = data.redirect;
    else router.push(data.redirect);
  }

  const card = (on: boolean) => `rounded-2xl border p-4 text-start transition ${on ? "border-primary bg-primary/10" : "border-ink/12 hover:border-ink/30"}`;
  const branchMissing = branches.length > 1 && !branchId;

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_420px]">
      <div className="space-y-10">
        {branches.length > 1 && (
          <section>
            <h2 className="mb-4 font-display text-2xl">{dict.branch}</h2>
            <BranchSelect />
          </section>
        )}

        <section>
          <h2 className="mb-4 font-display text-2xl">{dict.howToReceive}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {settings.modes.map((m) => (
              <button type="button" key={m} disabled={Boolean(table) && m !== "dine_in"} onClick={() => setMode(m)} className={`${card(mode === m)} disabled:opacity-40`}>
                <span className="block font-semibold">{dict[m]}</span>
                {m === "delivery" && <span className="mt-1 block text-xs text-muted">{settings.deliveryFee ? <Price value={settings.deliveryFee} /> : dict.free}</span>}
                {m === "pickup" && <span className="mt-1 block text-xs text-muted">~{settings.prepMinutes} {dict.minutes}</span>}
                {m === "dine_in" && table && <span className="mt-1 block text-xs text-primary">{dict.table} {table.label}</span>}
              </button>
            ))}
          </div>
          {dineIn && !table && (
            <input name="table" required maxLength={20} placeholder={dict.tableNumber} inputMode="numeric" className="field mt-4 max-w-xs" />
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl">{dict.yourDetails}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input name="name" required minLength={2} maxLength={80} placeholder={dict.name} autoComplete="name" className="field" />
            <input
              name="phone"
              required
              type="tel"
              minLength={6}
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={dict.phone}
              autoComplete="tel"
              dir="ltr"
              className="field rtl:text-end"
            />
          </div>
          <input name="email" type="email" placeholder={dict.email} autoComplete="email" dir="ltr" className="field rtl:text-end" />
          {mode === "delivery" && <textarea name="address" required rows={2} maxLength={300} placeholder={dict.address} autoComplete="street-address" className="field" />}
          <textarea name="notes" rows={2} maxLength={300} placeholder={dict.notes} className="field" />
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl">{dict.payment}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {dineIn && table && payAtEnd ? (
              <div className={card(true)}>
                <span className="block font-semibold">{dict.payAtEnd}</span>
                <span className="mt-1 block text-xs text-muted">{dict.payAtEndSub}</span>
              </div>
            ) : (
              <>
                {onlinePayment && (
                  <button type="button" onClick={() => setPay("online")} className={card(pay === "online")}>
                    <span className="block font-semibold">{dict.payOnline}</span>
                    <span className="mt-1 block text-xs text-muted">{dict.payOnlineSub}</span>
                  </button>
                )}
                {(settings.cashEnabled || dineIn) && (
                  <button type="button" onClick={() => setPay("cash")} className={card(pay === "cash")}>
                    <span className="block font-semibold">{dict.payCash}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
        <h2 className="font-display text-2xl">{dict.cart}</h2>
        <ul className="space-y-3 text-sm">
          {lines.map((l) => (
            <li key={l.key} className="flex justify-between gap-4">
              <span>
                <span className="text-muted">{l.qty}×</span> {tr(l.name, locale)}
                {(l.options.length > 0 || l.spice || l.note) && (
                  <span className="block text-xs text-muted">
                    {[...l.options.map((o) => tr(o.name, locale)), l.spice && d[`spice_${l.spice}`], l.note && `“${l.note}”`].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
              <Price value={l.unitPrice * l.qty} />
            </li>
          ))}
        </ul>

        {/* Promo code */}
        <div className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={dict.promoCode} className="field !py-2.5 font-mono text-sm uppercase" />
          <button type="button" onClick={applyPromo} disabled={code.length < 2} className="btn btn-ghost !px-4 !py-2.5">{dict.apply}</button>
        </div>
        {promoErr && <p className="text-xs text-red-400">{promoErr}</p>}
        {promo && <p className="text-xs text-emerald-400">✓ {promo.code}</p>}

        {/* Loyalty */}
        {settings.loyalty.enabled && (
          <div className="rounded-2xl border border-ink/10 p-4 text-sm">
            <p className="flex items-center justify-between">
              <span className="font-semibold">✦ {dict.loyalty}</span>
              {loyaltyStep === "idle" && otpAvailable && (
                <button type="button" onClick={sendCode} className="text-xs text-primary hover:underline">{dict.usePoints}</button>
              )}
            </p>
            {loyaltyStep === "sent" && (
              <div className="mt-3 space-y-2">
                <p className="text-xs text-muted">{dict.enterCode}</p>
                <div className="flex gap-2">
                  <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} maxLength={6} inputMode="numeric" className="field !py-2 text-center font-mono tracking-[0.4em]" />
                  <button type="button" onClick={verify} className="btn btn-ghost !px-4 !py-2">{dict.verify}</button>
                </div>
              </div>
            )}
            {loyaltyStep === "ready" && points && (
              <label className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-muted">{dict.pointsAvailable.replace("{n}", String(points.balance))}</span>
                {points.usable > 0 && (
                  <span className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={usePts} onChange={(e) => setUsePts(e.target.checked)} className="accent-[var(--c-primary)]" />
                    {dict.usePointsN.replace("{n}", String(points.usable))} (−<Price value={points.value} />)
                  </span>
                )}
              </label>
            )}
            {earn > 0 && <p className="mt-2 text-xs text-primary">{dict.earnPoints.replace("{n}", String(earn))}</p>}
          </div>
        )}

        <div className="gold-rule" />
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt>{dict.subtotal}</dt><dd><Price value={t.subtotal} /></dd></div>
          {t.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>{dict.discount}</dt><dd>−<Price value={t.discount} /></dd></div>}
          {mode === "delivery" && <div className="flex justify-between"><dt>{dict.delivery}</dt><dd>{t.deliveryFee ? <Price value={t.deliveryFee} /> : dict.free}</dd></div>}
          {t.tax > 0 && <div className="flex justify-between text-muted"><dt>{settings.taxInclusive ? dict.taxIncluded : dict.tax}</dt><dd><Price value={t.tax} /></dd></div>}
          <div className="flex justify-between pt-2 text-xl font-semibold"><dt>{dict.total}</dt><dd className="text-primary"><Price value={t.total} /></dd></div>
        </dl>
        {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <button disabled={busy || needsMin || !settings.acceptingOrders || branchMissing} className="btn btn-primary w-full">
          {busy ? dict.processing : dict.placeOrder}
        </button>
        {needsMin && <p className="text-center text-xs text-muted">{dict.minOrder}: <Price value={settings.minOrder} /></p>}
        {branchMissing && <p className="text-center text-xs text-muted">{dict.err_branch}</p>}
      </aside>
    </form>
  );
}
