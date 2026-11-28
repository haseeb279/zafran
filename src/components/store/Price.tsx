"use client";

import { formatMoney } from "@/lib/money";
import { useStore } from "./StoreProvider";

export function Price({ value, className = "" }: { value: number; className?: string }) {
  const { currency, locale } = useStore();
  return <span className={`tabular-nums ${className}`}>{formatMoney(value, currency, locale)}</span>;
}
