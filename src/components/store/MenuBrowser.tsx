"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { tr } from "@/lib/i18n";
import type { CategoryDTO } from "@/lib/menu";
import { DishCard } from "./DishCard";
import { useStore } from "./StoreProvider";

export function MenuBrowser({ categories }: { categories: CategoryDTO[] }) {
  const { dict, locale } = useStore();
  const [q, setQ] = useState("");
  const [veg, setVeg] = useState(false);
  const [active, setActive] = useState(categories[0]?.id);
  const navRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return categories
      .map((c) => ({
        ...c,
        items: c.items.filter(
          (i) =>
            (!veg || i.tags.includes("vegetarian") || i.tags.includes("vegan")) &&
            (!needle || Object.values(i.name).some((n) => n?.toLowerCase().includes(needle)) || tr(i.description, locale).toLowerCase().includes(needle)),
        ),
      }))
      .filter((c) => c.items.length);
  }, [categories, q, veg, locale]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id.replace("cat-", ""))),
      { rootMargin: "-30% 0px -60% 0px" },
    );
    document.querySelectorAll("[data-cat]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filtered]);

  useEffect(() => {
    navRef.current?.querySelector(`[data-pill="${active}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);

  return (
    <div>
      <div className="sticky top-[var(--header-h)] z-30 -mx-[clamp(1.25rem,4vw,3rem)] border-b border-ink/10 bg-bg/85 px-[clamp(1.25rem,4vw,3rem)] backdrop-blur-xl">
        <div className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
          <div ref={navRef} className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            {filtered.map((c) => (
              <a
                key={c.id}
                href={`#cat-${c.id}`}
                data-pill={c.id}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${active === c.id ? "bg-primary text-bg" : "text-ink/75 hover:text-ink"}`}
              >
                {tr(c.name, locale)}
              </a>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={dict.search} className="field !rounded-full !py-2.5 md:w-64" aria-label={dict.search} />
            <button
              onClick={() => setVeg((v) => !v)}
              className={`whitespace-nowrap rounded-full border px-4 text-sm transition ${veg ? "border-emerald-500 bg-emerald-500/15 text-emerald-300" : "border-ink/15 text-ink/75"}`}
              aria-pressed={veg}
            >
              ● {dict.vegOnly}
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 && <p className="py-24 text-center text-muted">{dict.noResults}</p>}

      <div className="space-y-20 py-12">
        {filtered.map((c) => (
          <section key={c.id} id={`cat-${c.id}`} data-cat className="scroll-mt-[calc(var(--header-h)+6rem)]">
            <div className="mb-8 flex items-end gap-6">
              <h2 className="font-display text-4xl md:text-5xl">{tr(c.name, locale)}</h2>
              <div className="gold-rule mb-3 flex-1" />
            </div>
            {c.schedule?.fromTime && c.schedule.toTime && (
              <p className={`-mt-4 mb-6 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${c.openNow ? "border-emerald-500/40 text-emerald-300" : "border-ink/15 text-muted"}`}>
                ◷ {dict.served} <span dir="ltr" className="tabular-nums">{c.schedule.fromTime}–{c.schedule.toTime}</span>
                {!c.openNow && <>· {dict.laterToday}</>}
              </p>
            )}
            {c.description && <p className="mb-8 max-w-2xl text-muted">{tr(c.description, locale)}</p>}
            <div className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
              {c.items.map((i) => (
                <DishCard key={i.id} item={i} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
