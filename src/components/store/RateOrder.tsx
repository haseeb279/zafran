"use client";

import { useState } from "react";
import { useStore } from "./StoreProvider";

function Stars({ value, onChange, size = "text-3xl", label }: { value: number; onChange: (n: number) => void; size?: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n}/5`}
          onClick={() => onChange(n)}
          className={`${size} leading-none transition hover:scale-110 ${n <= value ? "text-primary" : "text-ink/20"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/** Post-meal rating: overall + per dish. Feeds "highly rated" badges and the analytics rankings. */
export function RateOrder({ orderId, items }: { orderId: string; items: { id: string; name: string }[] }) {
  const { dict } = useStore();
  const [overall, setOverall] = useState(0);
  const [perItem, setPerItem] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (done) return <p className="card mt-10 p-8 text-center font-display text-2xl text-primary">{dict.thanksRating}</p>;

  async function submit() {
    setBusy(true);
    const r = await fetch(`/api/v1/orders/${orderId}/rate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ overall, comment: comment || undefined, items: Object.entries(perItem).map(([id, stars]) => ({ id, stars })) }),
    });
    setBusy(false);
    if (r.ok || r.status === 409) setDone(true);
  }

  return (
    <div className="card mt-10 space-y-6 p-6 sm:p-8">
      <div className="text-center">
        <h2 className="font-display text-3xl">{dict.rateTitle}</h2>
        <div className="mt-4 flex justify-center">
          <Stars value={overall} onChange={setOverall} size="text-4xl" label={dict.rateTitle} />
        </div>
      </div>
      {overall > 0 && (
        <>
          <div className="divide-y divide-ink/10">
            {items.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span>{i.name}</span>
                <Stars value={perItem[i.id] ?? 0} onChange={(n) => setPerItem((p) => ({ ...p, [i.id]: n }))} size="text-xl" label={i.name} />
              </div>
            ))}
          </div>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={500} placeholder={dict.comment} className="field" />
          <button onClick={submit} disabled={busy} className="btn btn-primary w-full">{dict.submitRating}</button>
        </>
      )}
    </div>
  );
}
