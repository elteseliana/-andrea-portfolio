/** Shabbat & Yom Tov windows (candle lighting → havdalah) for Ra'anana, from Hebcal. */
export type QuietWindow = {
  start: string; // ISO moment of candle lighting
  end: string; // ISO moment of havdalah
  date: string; // YYYY-MM-DD of candle lighting (Israel)
  candles: string; // "16:18"
  havdalah: string; // "17:19"
  title: string; // "Shabbat", "Pesach I", "Shabbat · Shavuot"…
  parasha: string | null;
};

type HebcalItem = { category: string; date: string; title: string; yomtov?: boolean; memo?: string };

const hhmm = (iso: string) => iso.slice(11, 16);
const day = (iso: string) => iso.slice(0, 10);

/** Pair each first candle-lighting with the next havdalah. Pure, so it can be tested. */
export function windowsFrom(items: HebcalItem[]): QuietWindow[] {
  const sorted = [...items].sort((a, b) => (a.date < b.date ? -1 : 1));
  const out: QuietWindow[] = [];
  let open: HebcalItem | null = null;
  for (const it of sorted) {
    if (it.category === "candles" && !open) open = it;
    if (it.category === "havdalah" && open) {
      const from = day(open.date);
      const to = day(it.date);
      const inside = sorted.filter((x) => x.date.slice(0, 10) > from && x.date.slice(0, 10) <= to);
      const holiday = inside.find((x) => x.category === "holiday" && x.yomtov)?.title;
      const parasha = inside.find((x) => x.category === "parashat")?.title ?? null;
      const hasShabbat = new Date(`${to}T12:00:00Z`).getUTCDay() === 6;
      out.push({
        start: open.date,
        end: it.date,
        date: from,
        candles: hhmm(open.date),
        havdalah: hhmm(it.date),
        title: hasShabbat ? (holiday ? `Shabbat · ${holiday}` : "Shabbat") : (holiday ?? "Yom Tov"),
        parasha,
      });
      open = null;
    }
  }
  return out;
}

/** The window you're in right now, if any. */
export function currentWindow(ws: QuietWindow[], now = new Date()): QuietWindow | null {
  return ws.find((w) => new Date(w.start) <= now && now < new Date(w.end)) ?? null;
}

/** True when notifications should stay quiet (used by reminders in Phase 6). */
export const isQuiet = (ws: QuietWindow[], now = new Date()) => !!currentWindow(ws, now);

/** The next window starting after now (or the current one). */
export function nextWindow(ws: QuietWindow[], now = new Date()): QuietWindow | null {
  return ws.find((w) => now < new Date(w.end)) ?? null;
}
