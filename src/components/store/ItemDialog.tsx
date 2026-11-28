"use client";

import { useEffect, useMemo, useState } from "react";
import { tr } from "@/lib/i18n";
import type { Spice } from "@/lib/types";
import { SpicePicker } from "./SpicePicker";
import { isOrderable, type MenuItemDTO } from "@/lib/menu";
import { useCart, type CartOption } from "./cart";
import { DishImage } from "./DishImage";
import { Price } from "./Price";
import { useStore } from "./StoreProvider";
import { Tags } from "./Tags";

export function ItemDialog({ item, onClose }: { item: MenuItemDTO; onClose: () => void }) {
  const { dict, locale } = useStore();
  const add = useCart((s) => s.add);
  const branchId = useCart((s) => s.branchId);
  const orderable = isOrderable(item, branchId);
  const [qty, setQty] = useState(1);
  const [spice, setSpice] = useState<Spice>("normal");
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(item.optionGroups.map((g) => [g.id, g.min > 0 && g.max === 1 && g.options[0] ? [g.options[0].id] : []])),
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const options: CartOption[] = useMemo(
    () =>
      item.optionGroups.flatMap((g) =>
        g.options.filter((o) => picked[g.id]?.includes(o.id)).map((o) => ({ groupId: g.id, optionId: o.id, name: o.name, priceDelta: o.priceDelta })),
      ),
    [item, picked],
  );
  const unit = item.price + options.reduce((s, o) => s + o.priceDelta, 0);
  const valid = item.optionGroups.every((g) => (picked[g.id]?.length ?? 0) >= g.min);

  const toggle = (gid: string, oid: string, max: number) =>
    setPicked((p) => {
      const cur = p[gid] ?? [];
      if (max === 1) return { ...p, [gid]: [oid] };
      if (cur.includes(oid)) return { ...p, [gid]: cur.filter((x) => x !== oid) };
      return cur.length >= max ? p : { ...p, [gid]: [...cur, oid] };
    });

  const name = tr(item.name, locale);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={name}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="fade-up relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-ink/10 bg-bg sm:rounded-[28px]">
        <DishImage src={item.image} alt={name} sizes="600px" className="aspect-[16/10] w-full shrink-0" />
        <button onClick={onClose} className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-bg/80 backdrop-blur" aria-label="Close">
          ✕
        </button>
        <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <div>
            <h3 className="font-display text-3xl">{name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{tr(item.description, locale)}</p>
            <div className="mt-3">
              <Tags tags={item.tags} spice={item.spiceLevel} dict={dict} max={5} />
            </div>
          </div>
          {item.optionGroups.map((g) => (
            <fieldset key={g.id}>
              <legend className="mb-3 flex w-full items-baseline justify-between">
                <span className="font-semibold">{tr(g.name, locale)}</span>
                <span className="text-xs text-muted">{g.min > 0 ? dict.required : g.max > 1 ? `${dict.chooseUpTo} ${g.max}` : dict.optional}</span>
              </legend>
              <div className="space-y-2">
                {g.options.map((o) => {
                  const on = picked[g.id]?.includes(o.id);
                  return (
                    <button
                      type="button"
                      key={o.id}
                      onClick={() => toggle(g.id, o.id, g.max)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-start transition ${on ? "border-primary bg-primary/10" : "border-ink/12 hover:border-ink/30"}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className={`grid size-5 place-items-center border ${g.max === 1 ? "rounded-full" : "rounded-md"} ${on ? "border-primary bg-primary text-bg" : "border-ink/30"}`}>
                          {on && <span className="text-[10px]">✓</span>}
                        </span>
                        {tr(o.name, locale)}
                      </span>
                      {o.priceDelta !== 0 && <span className="text-sm text-muted">+<Price value={o.priceDelta} /></span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {item.spiceAdjustable && (
            <fieldset>
              <legend className="mb-3 font-semibold">{dict.spiceLevel}</legend>
              <SpicePicker name={`spice-${item.id}`} value={spice} onChange={setSpice} />
            </fieldset>
          )}
          <label className="block">
            <span className="mb-2 block font-semibold">{dict.specialInstructions}</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 140))} rows={2} placeholder={dict.notePlaceholder} className="field resize-none text-sm" />
          </label>
        </div>
        <div className="flex items-center gap-4 border-t border-ink/10 p-5">
          <div className="inline-flex items-center rounded-full border border-ink/15">
            <button className="size-11" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <span className="w-6 text-center tabular-nums">{qty}</span>
            <button className="size-11" onClick={() => setQty((q) => Math.min(50, q + 1))}>+</button>
          </div>
          <button
            disabled={!valid || !orderable}
            onClick={() => {
              add(
                { itemId: item.id, slug: item.slug, name: item.name, image: item.image, unitPrice: unit, options, spiceAdjustable: item.spiceAdjustable, spice: item.spiceAdjustable ? spice : undefined, note: note.trim() || undefined },
                qty,
              );
              onClose();
            }}
            className="btn btn-primary flex-1 justify-between"
          >
            <span>{orderable ? dict.addToOrder : item.categoryOpen ? dict.soldOut : dict.laterToday}</span>
            <Price value={unit * qty} />
          </button>
        </div>
      </div>
    </div>
  );
}
