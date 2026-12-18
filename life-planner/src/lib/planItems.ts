import { endOf } from "./google/events";
import type { CalEvent, Category, Task } from "./types";

/** One thing on the calendar: a Google event or a planner task. */
export type PlanItem = {
  key: string;
  kind: "event" | "task";
  title: string;
  date: string;
  endDate: string;
  start: string | null; // "HH:MM"
  end: string | null;
  allDay: boolean;
  category: Category | null;
  done: boolean;
  readOnly: boolean;
  family: boolean;
  task?: Task;
  event?: CalEvent;
};

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const fromMin = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function buildItems(
  events: CalEvent[],
  tasks: Task[],
  categoryOf: (e: CalEvent) => Category | null,
): PlanItem[] {
  const out: PlanItem[] = [];
  for (const e of events) {
    // The planner's own events are drawn as their task (so they can be dragged and ticked).
    if (e.taskId) continue;
    out.push({
      key: `e:${e.calendarId}:${e.id}`,
      kind: "event",
      title: e.title,
      date: e.date,
      endDate: e.endDate,
      start: e.start,
      end: e.end,
      allDay: e.allDay,
      category: categoryOf(e),
      done: false,
      readOnly: true,
      family: e.source !== "main",
      event: e,
    });
  }
  for (const t of tasks) {
    if (!t.date) continue;
    const start = t.start_time ? t.start_time.slice(0, 5) : null;
    const end = start ? endOf(t.date, start, t.duration_min || 30) : null;
    out.push({
      key: `t:${t.id}`,
      kind: "task",
      title: t.title,
      date: t.date,
      endDate: t.date,
      start,
      // Clamp to midnight for drawing; Google still gets the real end.
      end: end ? (end.date === t.date ? end.time : "24:00") : null,
      allDay: !start,
      category: t.category,
      done: t.done,
      readOnly: false,
      family: false,
      task: t,
    });
  }
  return out.sort((a, b) => (a.start ?? "").localeCompare(b.start ?? "") || a.title.localeCompare(b.title));
}

export const onDate = (items: PlanItem[], d: string) => items.filter((i) => i.date <= d && d <= i.endDate);

/** Side-by-side lanes for overlapping timed items in one day. */
export function layoutLanes(items: PlanItem[]) {
  const timed = items
    .filter((i) => i.start)
    .map((i) => {
      const s = toMin(i.start!);
      const e = i.end ? (i.end === "24:00" ? 1440 : toMin(i.end)) : s + 30;
      return { item: i, s, e: Math.max(e, s + 15) };
    })
    .sort((a, b) => a.s - b.s || b.e - a.e);

  const placed: { item: PlanItem; s: number; e: number; lane: number; lanes: number }[] = [];
  let cluster: typeof placed = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    cluster.forEach((c) => (c.lanes = lanes));
    cluster = [];
  };
  for (const t of timed) {
    if (t.s >= clusterEnd) {
      flush();
      clusterEnd = -1;
    }
    const used = new Set(cluster.filter((c) => c.e > t.s).map((c) => c.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    const p = { ...t, lane, lanes: 1 };
    cluster.push(p);
    placed.push(p);
    clusterEnd = Math.max(clusterEnd, t.e);
  }
  flush();
  return placed;
}
