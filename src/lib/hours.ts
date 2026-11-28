import type { DayHours } from "./types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function nowInTz(tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { day: DAYS.indexOf(parts.weekday), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

const toMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Handles shifts that run past midnight (e.g. 12:00 → 01:00). */
export function isOpenNow(hours: DayHours[], tz: string) {
  const { day, minutes } = nowInTz(tz);
  const today = hours.find((h) => h.day === day);
  const yesterday = hours.find((h) => h.day === (day + 6) % 7);
  if (today && !today.closed) {
    const o = toMin(today.open), c = toMin(today.close);
    if (c > o ? minutes >= o && minutes < c : minutes >= o) return true;
  }
  if (yesterday && !yesterday.closed) {
    const o = toMin(yesterday.open), c = toMin(yesterday.close);
    if (c <= o && minutes < c) return true;
  }
  return false;
}

export function weekdayName(day: number, locale: string) {
  // 2023-01-01 was a Sunday
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + day)));
}

/** Start of "today" in the tenant's timezone, as a UTC Date. */
export function startOfTodayInTz(tz: string) {
  const now = new Date();
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const asUtc = new Date(`${ymd}T00:00:00Z`);
  const offset =
    new Date(now.toLocaleString("en-US", { timeZone: tz })).getTime() -
    new Date(now.toLocaleString("en-US", { timeZone: "UTC" })).getTime();
  return new Date(asUtc.getTime() - offset);
}

/** Today's date (YYYY-MM-DD) in a timezone. */
export function todayYmd(tz: string, d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** UTC instant of local midnight for a YYYY-MM-DD in a timezone. */
export function zonedDayStart(ymd: string, tz: string) {
  const guess = new Date(`${ymd}T00:00:00Z`);
  const offset =
    new Date(guess.toLocaleString("en-US", { timeZone: tz })).getTime() - new Date(guess.toLocaleString("en-US", { timeZone: "UTC" })).getTime();
  return new Date(guess.getTime() - offset);
}

export function addDays(ymd: string, n: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
