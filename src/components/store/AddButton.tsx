"use client";

import { useState } from "react";
import { isOrderable, type MenuItemDTO } from "@/lib/menu";
import { useCart } from "./cart";
import { ItemDialog } from "./ItemDialog";
import { useStore } from "./StoreProvider";

/** Quick-add for simple dishes; opens the customiser when the dish has options. */
export function AddButton({ item, className = "", big = false }: { item: MenuItemDTO; className?: string; big?: boolean }) {
  const { dict } = useStore();
  const add = useCart((s) => s.add);
  const branchId = useCart((s) => s.branchId);
  const orderable = isOrderable(item, branchId);
  const [open, setOpen] = useState(false);
  const needsDialog = item.optionGroups.length > 0;

  return (
    <>
      <button
        disabled={!orderable}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (needsDialog) setOpen(true);
          else add({ itemId: item.id, slug: item.slug, name: item.name, image: item.image, unitPrice: item.price, options: [], spiceAdjustable: item.spiceAdjustable });
        }}
        className={big ? `btn btn-primary ${className}` : `inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/50 px-4 text-sm font-semibold text-primary transition hover:bg-primary hover:text-bg disabled:opacity-40 ${className}`}
      >
        {orderable ? (big ? dict.addToOrder : `+ ${dict.add}`) : item.categoryOpen ? dict.soldOut : dict.laterToday}
      </button>
      {open && <ItemDialog item={item} onClose={() => setOpen(false)} />}
    </>
  );
}
