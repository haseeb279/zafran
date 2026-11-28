"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LOCALE_LABELS } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import { cartCount, useCart } from "./cart";
import { useHydrated, useStore } from "./StoreProvider";

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
        scrolled ? "border-b border-ink/10 bg-bg/80 backdrop-blur-xl" : "bg-gradient-to-b from-bg/70 to-transparent"
      }`}
    >
      {children}
    </header>
  );
}

export function LangSwitcher({ locales }: { locales: Locale[] }) {
  const { locale } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  if (locales.length < 2) return null;
  return (
    <div className="flex items-center rounded-full border border-ink/15 p-0.5 text-xs">
      {locales.map((l) => (
        <button
          key={l}
          onClick={() => router.push(pathname.replace(/^\/[a-z]{2}(?=\/|$)/, `/${l}`))}
          className={`rounded-full px-3 py-1.5 transition ${l === locale ? "bg-primary text-bg" : "text-muted hover:text-ink"}`}
          aria-current={l === locale}
          lang={l}
        >
          {l === "en" ? "EN" : LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}

export function CartButton() {
  const { dict } = useStore();
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const hydrated = useHydrated();
  const n = hydrated ? cartCount(lines) : 0;
  return (
    <button onClick={() => setOpen(true)} className="btn btn-primary !px-5 !py-2.5" aria-label={dict.cart}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 7h12l-1 13H7L6 7Z" />
        <path d="M9 7a3 3 0 1 1 6 0" />
      </svg>
      <span className="tabular-nums">{n}</span>
    </button>
  );
}
