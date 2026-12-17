import * as chrono from "chrono-node";
import { TZ } from "./dates";

export type Parsed = {
  title: string;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:MM
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pulls an obvious English date/time out of a quick note.
 * "dentist Tue 4pm" → { title: "dentist", date: next Tuesday, time: "16:00" }.
 * Hebrew (or anything chrono doesn't understand) is left exactly as typed.
 */
export function parseCapture(text: string, now: Date = new Date()): Parsed {
  const raw = text.trim();
  const results = chrono.en.GB.parse(raw, { instant: now, timezone: TZ }, { forwardDate: true });
  const hit = results[0];
  if (!hit) return { title: raw, date: null, time: null };

  const s = hit.start;
  const date = `${s.get("year")}-${pad(s.get("month")!)}-${pad(s.get("day")!)}`;
  const time = s.isCertain("hour") ? `${pad(s.get("hour")!)}:${pad(s.get("minute") ?? 0)}` : null;

  const before = raw.slice(0, hit.index);
  const after = raw.slice(hit.index + hit.text.length);
  const title =
    `${before} ${after}`
      .replace(/\s+/g, " ")
      .replace(/\s+(on|at|by|for|this|next)\s*$/i, "")
      .replace(/^\s*(on|at|by)\s+/i, "")
      .replace(/[\s,–-]+$/, "")
      .trim() || raw;

  return { title, date, time };
}
