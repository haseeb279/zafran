"use client";

import Link from "next/link";
import { useState } from "react";
import { activeTable, useCart } from "./cart";
import { useHydrated, useStore } from "./StoreProvider";

/** Floating bar shown to guests who scanned a table QR: call waiter, request bill, view bill. */
export function TableDock() {
  const { dict, locale } = useStore();
  const table = activeTable(useCart((s) => s.table));
  const hydrated = useHydrated();
  const [sent, setSent] = useState<string | null>(null);
  if (!hydrated || !table) return null;

  async function call(type: "waiter" | "bill") {
    const r = await fetch(`/api/v1/table/${table!.token}/call`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type }) });
    if (r.ok) {
      setSent(type === "waiter" ? dict.waiterComing : dict.billRequested);
      setTimeout(() => setSent(null), 5000);
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="fade-up flex items-center gap-1 rounded-full border border-primary/30 bg-bg/90 p-1.5 text-sm shadow-2xl backdrop-blur-xl">
        <span className="rounded-full bg-primary px-4 py-2 font-semibold text-bg">
          {dict.table} {table.label}
        </span>
        {sent ? (
          <span className="px-4 text-primary">{sent}</span>
        ) : (
          <>
            <button onClick={() => call("waiter")} className="rounded-full px-3 py-2 hover:bg-ink/10">🛎 {dict.callWaiter}</button>
            <Link href={`/${locale}/t/${table.token}/bill`} className="rounded-full px-3 py-2 hover:bg-ink/10">🧾 {dict.viewBill}</Link>
          </>
        )}
      </div>
    </div>
  );
}
