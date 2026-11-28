import type { L, Locale } from "./types";

export const LOCALES = ["en", "ar", "ur"] as const satisfies readonly Locale[];
export const LOCALE_LABELS: Record<Locale, string> = { en: "English", ar: "العربية", ur: "اردو" };
export const RTL_LOCALES = new Set<Locale>(["ar", "ur"]);

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);
export const dirOf = (l: Locale) => (RTL_LOCALES.has(l) ? "rtl" : "ltr");

/** Read a localised field with graceful fallback. */
export function tr(field: unknown, locale: Locale, fallback: Locale = "en"): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (typeof field !== "object") return "";
  const f = field as L;
  return f[locale] || f[fallback] || Object.values(f).find(Boolean) || "";
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "item"
  );
}
