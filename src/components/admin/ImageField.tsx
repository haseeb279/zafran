"use client";

import { useRef, useState } from "react";

export function ImageField({ name, label, defaultValue, aspect = "aspect-video" }: { name: string; label: string; defaultValue?: string | null; aspect?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setUrl(data.url);
    else setErr(data.error ?? "Upload failed");
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) upload(f);
        }}
        className={`group relative ${aspect} cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 transition hover:border-amber-500`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-center text-sm text-stone-500">
            <div>
              <div className="text-2xl">⇪</div>
              Drop an image or click to upload
              <div className="text-xs text-stone-400">JPG, PNG, WebP, AVIF · max 6 MB</div>
            </div>
          </div>
        )}
        {busy && <div className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-medium">Uploading…</div>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <div className="mt-2 flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="…or paste an image URL"
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs outline-none focus:border-amber-600"
        />
        {url && (
          <button type="button" onClick={() => setUrl("")} className="rounded-lg border border-stone-300 px-3 text-xs hover:bg-stone-100">
            Remove
          </button>
        )}
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
