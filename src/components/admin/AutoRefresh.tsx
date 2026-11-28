"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Live kitchen board: refreshes server data and chimes when a new order arrives. */
export function AutoRefresh({ latest, seconds = 15 }: { latest?: string; seconds?: number }) {
  const router = useRouter();
  const prev = useRef(latest);
  useEffect(() => {
    const t = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  useEffect(() => {
    if (prev.current && latest && latest !== prev.current) {
      try {
        const ctx = new AudioContext();
        [880, 1320].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.frequency.value = f;
          g.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.18);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.4);
          o.connect(g).connect(ctx.destination);
          o.start(ctx.currentTime + i * 0.18);
          o.stop(ctx.currentTime + i * 0.18 + 0.4);
        });
      } catch {}
    }
    prev.current = latest;
  }, [latest]);
  return null;
}
