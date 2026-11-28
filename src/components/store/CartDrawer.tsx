"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import type { MenuItemDTO } from "@/lib/menu";
import { AddButton } from "./AddButton";
import { activeTable, cartSubtotal, useCart, type CartLine } from "./cart";
import { DishImage } from "./DishImage";
import { Price } from "./Price";
import { SpicePicker } from "./SpicePicker";
import { useHydrated, useStore } from "./StoreProvider";

function Line({ l }: { l: CartLine }) {
  const { dict, locale } = useStore();
  const { setQty, update } = useCart();
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(l.note ?? "");
  return (
    <div className="flex gap-4">
      <DishImage src={l.image} alt={tr(l.name, locale)} sizes="80px" className="size-20 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex justify-between gap-3">
          <p className="font-medium">{tr(l.name, locale)}</p>
          <Price value={l.unitPrice * l.qty} className="text-sm text-primary" />
        </div>
        {l.options.length > 0 && <p className="text-xs text-muted">{l.options.map((o) => tr(o.name, locale)).join(" · ")}</p>}
        {l.spiceAdjustable && <SpicePicker compact name={`s-${l.key}`} value={l.spice ?? "normal"} onChange={(spice) => update(l.key, { spice })} />}
        {editing ? (
          <div className="flex gap-2">
            <input
              autoFocus
              value={note}
              maxLength={140}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (update(l.key, { note: note.trim() || undefined }), setEditing(false))}
              placeholder={dict.notePlaceholder}
              className="field !py-2 text-xs"
            />
            <button className="rounded-full border border-primary/50 px-3 text-xs text-primary" onClick={() => (update(l.key, { note: note.trim() || undefined }), setEditing(false))}>
              ✓
            </button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="block text-start text-xs text-muted hover:text-primary">
            {l.note ? <span className="italic text-ink/80">“{l.note}” ✎</span> : `+ ${dict.addNote}`}
          </button>
        )}
        <div className="inline-flex items-center rounded-full border border-ink/15">
          <button className="size-8" onClick={() => setQty(l.key, l.qty - 1)} aria-label="-">−</button>
          <span className="w-6 text-center text-sm tabular-nums">{l.qty}</span>
          <button className="size-8" onClick={() => setQty(l.key, l.qty + 1)} aria-label="+">+</button>
        </div>
      </div>
    </div>
  );
}

function GoesWellWith({ ids }: { ids: string[] }) {
  const { dict, locale } = useStore();
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const key = [...new Set(ids)].sort().join(",");
  useEffect(() => {
    if (!key) return setItems([]);
    const t = setTimeout(() => {
      fetch(`/api/v1/recommendations?ids=${encodeURIComponent(key)}`)
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d) => setItems(d.items ?? []))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [key]);
  if (!items.length) return null;
  return (
    <div className="border-t border-ink/10 pt-5">
      <p className="eyebrow mb-3">{dict.goesWellWith}</p>
      <div className="no-scrollbar -mx-6 flex gap-3 overflow-x-auto px-6">
        {items.map((i) => (
          <div key={i.id} className="card w-40 shrink-0 overflow-hidden">
            <DishImage src={i.image} alt={tr(i.name, locale)} sizes="160px" className="aspect-[4/3] w-full" />
            <div className="space-y-2 p-3">
              <p className="line-clamp-1 text-sm">{tr(i.name, locale)}</p>
              <div className="flex items-center justify-between">
                <Price value={i.price} className="text-xs text-primary" />
                <AddButton item={i} className="!h-8 !px-3 !text-xs" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { dict, locale, settings } = useStore();
  const { lines, open, setOpen, table } = useCart();
  const hydrated = useHydrated();
  const subtotal = cartSubtotal(lines);
  const atTable = activeTable(table);
  const belowMin = !atTable && subtotal < settings.minOrder;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  if (!hydrated) return null;

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-label={dict.cart}
        className={`absolute inset-y-0 end-0 flex w-full max-w-md flex-col border-s border-ink/10 bg-bg shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.2,.7,.2,1)] ${
          open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-ink/10 p-6">
          <div>
            <h2 className="font-display text-3xl">{dict.cart}</h2>
            {atTable && <p className="mt-1 text-xs text-primary">{dict.table} {atTable.label}</p>}
          </div>
          <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full border border-ink/15 hover:border-primary" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {lines.length === 0 && <p className="pt-10 text-center text-muted">{dict.emptyCart}</p>}
          {lines.map((l) => (
            <Line key={l.key} l={l} />
          ))}
          {lines.length > 0 && <GoesWellWith ids={lines.map((l) => l.itemId)} />}
        </div>

        {lines.length > 0 && (
          <div className="space-y-4 border-t border-ink/10 p-6">
            <div className="flex justify-between text-lg">
              <span>{dict.subtotal}</span>
              <Price value={subtotal} />
            </div>
            {belowMin && (
              <p className="text-sm text-muted">
                {dict.minOrder}: <Price value={settings.minOrder} />
              </p>
            )}
            {!settings.acceptingOrders ? (
              <p className="text-sm text-red-400">{dict.notAccepting}</p>
            ) : (
              <Link
                href={`/${locale}/checkout`}
                onClick={() => setOpen(false)}
                className={`btn btn-primary w-full ${belowMin ? "pointer-events-none opacity-50" : ""}`}
                aria-disabled={belowMin}
              >
                {dict.checkout}
              </Link>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
