"use client";

import Link from "next/link";
import { tr } from "@/lib/i18n";
import { isOrderable, type MenuItemDTO } from "@/lib/menu";
import { useCart } from "./cart";
import { AddButton } from "./AddButton";
import { DishImage } from "./DishImage";
import { Price } from "./Price";
import { useStore } from "./StoreProvider";
import { Tags } from "./Tags";

export function DishCard({ item, variant = "row" }: { item: MenuItemDTO; variant?: "row" | "tall" }) {
  const { dict, locale } = useStore();
  const branchId = useCart((s) => s.branchId);
  const orderable = isOrderable(item, branchId);
  const name = tr(item.name, locale);
  const stars = item.rating && (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title={`${item.rating.count} ${dict.reviews}`}>
      <span className="text-primary">★</span>
      <span className="tabular-nums">{item.rating.avg.toFixed(1)}</span>
    </span>
  );
  const hasOptions = item.optionGroups.some((g) => g.min > 0 && g.options.some((o) => o.priceDelta > 0));
  const href = `/${locale}/menu/${item.slug}`;

  if (variant === "tall") {
    return (
      <article className="group card overflow-hidden">
        <Link href={href} aria-label={name}>
          <DishImage src={item.image} alt={name} className="aspect-[4/5] w-full" />
        </Link>
        <div className="space-y-3 p-6">
          <div className="flex items-center justify-between gap-2">
            <Tags tags={item.tags} spice={item.spiceLevel} dict={dict} />
            {stars}
          </div>
          <h3 className="font-display text-2xl leading-tight">
            <Link href={href} className="hover:text-primary">{name}</Link>
          </h3>
          <p className="line-clamp-2 text-sm text-muted">{tr(item.description, locale)}</p>
          <div className="flex items-center justify-between pt-2">
            <span className="text-primary">
              {hasOptions && <span className="me-1 text-xs text-muted">{dict.from}</span>}
              <Price value={item.price} />
            </span>
            <AddButton item={item} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`group flex gap-5 rounded-[var(--r-brand)] p-3 transition hover:bg-surface ${orderable ? "" : "opacity-50"}`}>
      <Link href={href} className="shrink-0">
        <DishImage src={item.image} alt={name} sizes="140px" className="size-28 rounded-2xl sm:size-32" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline gap-3">
          <Link href={href} className="font-display text-xl leading-tight hover:text-primary sm:text-2xl">
            {name}
          </Link>
          <span className="mt-2 h-px flex-1 border-b border-dotted border-ink/20" />
          <span className="whitespace-nowrap text-primary">
            {hasOptions && <span className="me-1 text-xs text-muted">{dict.from}</span>}
            <Price value={item.price} />
          </span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{tr(item.description, locale)}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Tags tags={item.tags} spice={item.spiceLevel} dict={dict} />
            {stars}
          </div>
          <AddButton item={item} />
        </div>
      </div>
    </article>
  );
}
