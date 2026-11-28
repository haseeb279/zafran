"use client";

import { useEffect } from "react";
import { activeTable, useCart } from "./cart";
import { useHydrated, useStore } from "./StoreProvider";

/** Shown only for multi-branch restaurants. A scanned table locks the branch. */
export function BranchSelect({ className = "" }: { className?: string }) {
  const { branches, dict } = useStore();
  const { branchId, setBranch, table } = useCart();
  const hydrated = useHydrated();
  useEffect(() => {
    if (hydrated && branches.length && !branches.some((b) => b.id === branchId)) setBranch(branches.length === 1 ? branches[0].id : null);
  }, [hydrated, branches, branchId, setBranch]);
  if (!hydrated || branches.length < 2) return null;
  const locked = Boolean(activeTable(table));
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">{dict.branch}</span>
      <span aria-hidden className="pointer-events-none absolute start-3 text-xs text-primary">📍</span>
      <select
        value={branchId ?? ""}
        disabled={locked}
        onChange={(e) => setBranch(e.target.value || null)}
        className="appearance-none rounded-full border border-ink/15 bg-transparent py-2 pe-4 ps-8 text-xs text-ink/80 outline-none focus:border-primary"
      >
        <option value="" className="bg-bg">{dict.chooseBranch}</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id} className="bg-bg">{b.name}</option>
        ))}
      </select>
    </label>
  );
}
