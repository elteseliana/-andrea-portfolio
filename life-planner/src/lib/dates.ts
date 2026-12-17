/** All "today / this week" maths happens in Israel time, whatever device you're on. */
export const TZ = "Asia/Jerusalem";

const isoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "YYYY-MM-DD" for a moment, in Israel time. */
export function isoDate(d: Date = new Date()): string {
  return isoFmt.format(d);
}

export function todayISO(): string {
  return isoDate(new Date());
}

/** "HH:MM" right now in Israel time. */
export function nowTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

/** Parse "YYYY-MM-DD" as a calendar date (noon UTC avoids any DST edge). */
export function fromISO(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function addDays(iso: string, n: number): string {
  const d = fromISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function daysUntil(iso: string): number {
  return daysBetween(todayISO(), iso);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(iso: string): number {
  return fromISO(iso).getUTCDay();
}

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...opts,
  }).format(fromISO(iso));
}

/** "Today", "Tomorrow", "Yesterday" or "Tue 16 Dec". */
export function friendlyDay(iso: string): string {
  const diff = daysUntil(iso);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return formatDay(iso);
}

/** "16:00" from "16:00:00". */
export function shortTime(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : "";
}

export function greeting(): string {
  const h = Number(nowTime().slice(0, 2));
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** Day of cycle: days since period start + 1. */
export function cycleDay(periodStart: string | null | undefined, today = todayISO()): number | null {
  if (!periodStart) return null;
  const d = daysBetween(periodStart, today) + 1;
  return d >= 1 ? d : null;
}
