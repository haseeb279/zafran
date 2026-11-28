/** Time-based menus: breakfast, lunch, Ramadan iftar/suhoor, weekend specials… */

export interface Schedule {
  days: number[];
  fromTime: string | null;
  toTime: string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
}

function localNow(tz: string, now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return {
    ymd: `${p.year}-${p.month}-${p.day}`,
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

const toMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const ymd = (d: Date | string) => (typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10));

export function isScheduledNow(s: Schedule, tz: string, now = new Date()) {
  const n = localNow(tz, now);
  if (s.startDate && n.ymd < ymd(s.startDate)) return false;
  if (s.endDate && n.ymd > ymd(s.endDate)) return false;
  if (!s.fromTime || !s.toTime) return s.days.length === 0 || s.days.includes(n.day);
  const from = toMin(s.fromTime), to = toMin(s.toTime);
  if (from < to) return (s.days.length === 0 || s.days.includes(n.day)) && n.minutes >= from && n.minutes < to;
  // Window crosses midnight (e.g. suhoor 22:00 → 03:30): belongs to the day it started.
  if (n.minutes >= from) return s.days.length === 0 || s.days.includes(n.day);
  if (n.minutes < to) return s.days.length === 0 || s.days.includes((n.day + 6) % 7);
  return false;
}

export function hasSchedule(s: Schedule) {
  return s.days.length > 0 || Boolean(s.fromTime && s.toTime) || Boolean(s.startDate) || Boolean(s.endDate);
}
