"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Dict } from "@/lib/dictionaries";
import type { Locale, Settings } from "@/lib/types";

export interface StoreCtx {
  locale: Locale;
  dict: Dict;
  currency: string;
  settings: Settings;
  onlinePayment: boolean;
  tenantName: string;
  branches: { id: string; name: string }[];
  /** Loyalty redemption needs a channel (WhatsApp) to deliver the code */
  otpAvailable: boolean;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ value, children }: { value: StoreCtx; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}

/** Avoids hydration mismatch for values read from localStorage. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
