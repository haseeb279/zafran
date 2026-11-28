import { LOCALE_LABELS, dirOf } from "@/lib/i18n";
import type { L, Locale } from "@/lib/types";

export const inputCls =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-600 focus:ring-4 focus:ring-amber-600/10";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ title, description, children, className = "" }: { title?: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}>
      {title && (
        <header className="mb-5">
          <h2 className="font-semibold text-stone-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
        </header>
      )}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function LocalizedField({
  name,
  label,
  locales,
  value,
  textarea,
  rows = 3,
  required,
  hint,
}: {
  name: string;
  label: string;
  locales: Locale[];
  value?: L | null;
  textarea?: boolean;
  rows?: number;
  required?: boolean;
  hint?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium text-stone-700">{label}</legend>
      {locales.map((l, i) => (
        <div key={l} className="relative">
          <span className="pointer-events-none absolute end-3 top-2.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-stone-500">
            {l === "en" ? "EN" : LOCALE_LABELS[l]}
          </span>
          {textarea ? (
            <textarea name={`${name}.${l}`} defaultValue={value?.[l] ?? ""} rows={rows} dir={dirOf(l)} lang={l} required={required && i === 0} className={`${inputCls} pe-20`} />
          ) : (
            <input name={`${name}.${l}`} defaultValue={value?.[l] ?? ""} dir={dirOf(l)} lang={l} required={required && i === 0} className={`${inputCls} pe-20`} />
          )}
        </div>
      ))}
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
    </fieldset>
  );
}

export function Toggle({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-stone-300 transition after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-amber-600 peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
      <span>
        <span className="block text-sm font-medium text-stone-800">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

export function Badge({ children, tone = "stone" }: { children: React.ReactNode; tone?: "stone" | "amber" | "green" | "red" | "blue" }) {
  const t = {
    stone: "bg-stone-100 text-stone-700",
    amber: "bg-amber-100 text-amber-800",
    green: "bg-emerald-100 text-emerald-800",
    red: "bg-red-100 text-red-700",
    blue: "bg-sky-100 text-sky-800",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}
