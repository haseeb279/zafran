"use client";

import { SPICES, type Spice } from "@/lib/types";
import { useStore } from "./StoreProvider";

const CHILI: Record<Spice, string> = { mild: "🌶", normal: "🌶🌶", spicy: "🌶🌶🌶" };

/** Mild / Normal / Spicy radio group — used in the dish dialog and on each cart line. */
export function SpicePicker({ value, onChange, name, compact = false }: { value: Spice; onChange: (s: Spice) => void; name: string; compact?: boolean }) {
  const { dict } = useStore();
  return (
    <div role="radiogroup" aria-label={dict.spiceLevel} className={`inline-flex rounded-full border border-ink/15 p-0.5 ${compact ? "text-[11px]" : "text-sm"}`}>
      {SPICES.map((s) => (
        <label
          key={s}
          className={`flex cursor-pointer items-center gap-1 rounded-full transition ${compact ? "px-2.5 py-1" : "px-4 py-2"} ${
            value === s ? (s === "spicy" ? "bg-red-500/90 text-white" : "bg-primary text-bg") : "text-muted hover:text-ink"
          }`}
        >
          <input type="radio" name={name} value={s} checked={value === s} onChange={() => onChange(s)} className="sr-only" />
          {!compact && <span aria-hidden className="text-[10px]">{CHILI[s]}</span>}
          {dict[`spice_${s}`]}
        </label>
      ))}
    </div>
  );
}
