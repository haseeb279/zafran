"use client";

import { useState } from "react";
import { LOCALE_LABELS, dirOf } from "@/lib/i18n";
import type { L, Locale } from "@/lib/types";

interface Opt { name: L; price: string }
interface Group { name: L; min: number; max: number; options: Opt[] }

const cls = "w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm outline-none focus:border-amber-600";

/** Sizes, spice levels, add-ons… Serialises to JSON for the server action. */
export function OptionGroupsEditor({
  locales,
  initial,
  digits,
}: {
  locales: Locale[];
  initial: { name: L; min: number; max: number; options: { name: L; priceDelta: number }[] }[];
  digits: number;
}) {
  const [groups, setGroups] = useState<Group[]>(
    initial.map((g) => ({ ...g, options: g.options.map((o) => ({ name: o.name, price: String(o.priceDelta / 10 ** digits) })) })),
  );
  const set = (gi: number, patch: Partial<Group>) => setGroups((gs) => gs.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const setOpt = (gi: number, oi: number, patch: Partial<Opt>) =>
    set(gi, { options: groups[gi].options.map((o, i) => (i === oi ? { ...o, ...patch } : o)) });

  const serialised = JSON.stringify(
    groups.map((g) => ({
      name: g.name,
      min: g.min,
      max: Math.max(1, g.max),
      options: g.options.map((o) => ({ name: o.name, priceDelta: Math.round((parseFloat(o.price) || 0) * 10 ** digits) })),
    })),
  );

  return (
    <div className="space-y-4">
      <input type="hidden" name="optionGroups" value={serialised} />
      {groups.map((g, gi) => (
        <div key={gi} className="rounded-xl border border-stone-200 bg-stone-50 p-4">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            <div className="grid gap-2 sm:grid-cols-2">
              {locales.map((l) => (
                <input key={l} dir={dirOf(l)} placeholder={`Group name (${l === "en" ? "EN" : LOCALE_LABELS[l]})`} value={g.name[l] ?? ""} onChange={(e) => set(gi, { name: { ...g.name, [l]: e.target.value } })} className={cls} />
              ))}
            </div>
            <label className="text-xs text-stone-500">
              Min
              <input type="number" min={0} value={g.min} onChange={(e) => set(gi, { min: +e.target.value })} className={`${cls} w-16`} />
            </label>
            <label className="text-xs text-stone-500">
              Max
              <input type="number" min={1} value={g.max} onChange={(e) => set(gi, { max: +e.target.value })} className={`${cls} w-16`} />
            </label>
            <button type="button" onClick={() => setGroups((gs) => gs.filter((_, i) => i !== gi))} className="rounded-lg px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
              Remove group
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {g.options.map((o, oi) => (
              <div key={oi} className="flex flex-wrap items-center gap-2">
                {locales.map((l) => (
                  <input key={l} dir={dirOf(l)} placeholder={`Option (${l === "en" ? "EN" : LOCALE_LABELS[l]})`} value={o.name[l] ?? ""} onChange={(e) => setOpt(gi, oi, { name: { ...o.name, [l]: e.target.value } })} className={`${cls} min-w-32 flex-1`} />
                ))}
                <input type="number" step="any" placeholder="+ price" value={o.price} onChange={(e) => setOpt(gi, oi, { price: e.target.value })} className={`${cls} w-28`} />
                <button type="button" onClick={() => set(gi, { options: g.options.filter((_, i) => i !== oi) })} className="px-2 text-stone-400 hover:text-red-600" aria-label="Remove option">
                  ✕
                </button>
              </div>
            ))}
            <button type="button" onClick={() => set(gi, { options: [...g.options, { name: {}, price: "0" }] })} className="text-sm font-medium text-amber-700 hover:underline">
              + Add option
            </button>
          </div>
          <p className="mt-2 text-xs text-stone-500">Min 1 + Max 1 = required single choice (e.g. size). Min 0 + Max 3 = optional add-ons.</p>
        </div>
      ))}
      <button type="button" onClick={() => setGroups((gs) => [...gs, { name: {}, min: 0, max: 1, options: [{ name: {}, price: "0" }] }])} className="rounded-xl border border-dashed border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 hover:border-amber-500">
        + Add option group
      </button>
    </div>
  );
}
