const intlLocale = (locale: string) =>
  locale === "ar" ? "ar-u-nu-latn" : locale === "ur" ? "ur-u-nu-latn" : "en";

export function fractionDigits(currency: string): number {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** formatMoney(5250, "QAR", "en") → "QAR 52.50"; whole amounts drop decimals. */
export function formatMoney(minor: number, currency: string, locale = "en") {
  const d = fractionDigits(currency);
  const whole = minor % 10 ** d === 0;
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : d,
    maximumFractionDigits: d,
  }).format(minor / 10 ** d);
}

export function toMinor(value: FormDataEntryValue | string | number | null | undefined, currency: string) {
  const n = parseFloat(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 10 ** fractionDigits(currency));
}

export function fromMinor(minor: number | null | undefined, currency: string) {
  if (minor == null) return "";
  return (minor / 10 ** fractionDigits(currency)).toString();
}
