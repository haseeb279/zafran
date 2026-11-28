"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { L, Spice } from "@/lib/types";

export interface CartOption { groupId: string; optionId: string; name: L; priceDelta: number }
export interface CartLine {
  key: string;
  itemId: string;
  slug: string;
  name: L;
  image?: string | null;
  unitPrice: number; // base + option deltas (display only; server recomputes)
  qty: number;
  options: CartOption[];
  spiceAdjustable?: boolean;
  spice?: Spice;
  note?: string;
}

export interface TableCtx { token: string; label: string; branchId: string; at: number }

interface CartState {
  lines: CartLine[];
  open: boolean;
  branchId: string | null;
  table: TableCtx | null;
  add: (line: Omit<CartLine, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  update: (key: string, patch: Partial<Pick<CartLine, "spice" | "note">>) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setBranch: (id: string | null) => void;
  setTable: (t: TableCtx | null) => void;
}

const keyOf = (l: Pick<CartLine, "itemId" | "options" | "spice" | "note">) =>
  [l.itemId, ...l.options.map((o) => o.optionId).sort(), l.spice ?? "", (l.note ?? "").trim().toLowerCase()].join("|");

/** Merge lines that became identical (e.g. after editing spice/note). */
const dedupe = (lines: CartLine[]) => {
  const out: CartLine[] = [];
  for (const l of lines) {
    const hit = out.find((x) => x.key === l.key);
    if (hit) hit.qty = Math.min(50, hit.qty + l.qty);
    else out.push({ ...l });
  }
  return out;
};

export const TABLE_TTL = 6 * 60 * 60 * 1000;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      open: false,
      branchId: null,
      table: null,
      add: (line, qty = 1) => {
        const withSpice = { ...line, spice: line.spiceAdjustable ? (line.spice ?? "normal") : undefined };
        const key = keyOf(withSpice);
        set({ open: true, lines: dedupe([...get().lines, { ...withSpice, key, qty }]) });
      },
      setQty: (key, qty) =>
        set({ lines: qty <= 0 ? get().lines.filter((l) => l.key !== key) : get().lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l)) }),
      update: (key, patch) =>
        set({
          lines: dedupe(
            get().lines.map((l) => {
              if (l.key !== key) return l;
              const next = { ...l, ...patch };
              return { ...next, key: keyOf(next) };
            }),
          ),
        }),
      remove: (key) => set({ lines: get().lines.filter((l) => l.key !== key) }),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      setBranch: (branchId) => set({ branchId }),
      setTable: (table) => set({ table, ...(table ? { branchId: table.branchId } : {}) }),
    }),
    { name: "zf-cart", partialize: (s) => ({ lines: s.lines, branchId: s.branchId, table: s.table }) },
  ),
);

/** Table context is only valid for a few hours after scanning. */
export const activeTable = (t: TableCtx | null) => (t && Date.now() - t.at < TABLE_TTL ? t : null);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.qty, 0);
