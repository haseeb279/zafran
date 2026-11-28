"use client";

import { useEffect, useRef } from "react";

export function ColorField({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const swatch = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const s = swatch.current!, t = text.current!;
    const fromSwatch = () => (t.value = s.value);
    const fromText = () => /^#[0-9a-fA-F]{6}$/.test(t.value) && (s.value = t.value);
    s.addEventListener("input", fromSwatch);
    t.addEventListener("input", fromText); // also fired by ThemePresets
    return () => {
      s.removeEventListener("input", fromSwatch);
      t.removeEventListener("input", fromText);
    };
  }, []);
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      <span className="flex items-center gap-2">
        <input ref={swatch} type="color" defaultValue={defaultValue} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-stone-300" aria-label={label} />
        <input
          ref={text}
          name={name}
          defaultValue={defaultValue}
          pattern="^#[0-9a-fA-F]{6}$"
          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-amber-600"
        />
      </span>
    </label>
  );
}
