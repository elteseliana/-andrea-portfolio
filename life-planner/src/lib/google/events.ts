/**
 * Turning Google Calendar events into planner shapes and back.
 * Pure functions (no network) so they can be tested.
 */
import { categoryFromGoogleColor, categoryMeta } from "../categories";
import { TZ, addDays, isoDate } from "../dates";
import type { CalEvent, Task } from "../types";

/** Marks on every event the planner creates. Google keeps these private to this account. */
export const APP_KEY = "lpApp";
export const TASK_KEY = "lpTaskId";

export type GTime = { date?: string; dateTime?: string; timeZone?: string };
export type GEvent = {
  id: string;
  status?: "confirmed" | "tentative" | "cancelled";
  etag?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  colorId?: string;
  start?: GTime;
  end?: GTime;
  updated?: string;
  recurringEventId?: string;
  extendedProperties?: { private?: Record<string, string> };
};

/**
 * Each task's event gets an id made from the task's id, so two syncs running at once
 * (phone + laptop) can never create the same event twice.
 */
export const eventIdFor = (taskId: string) => "lp" + taskId.replace(/-/g, "").toLowerCase();

/** True only when Google says the planner created this event for exactly this task. */
export function isOwnedBy(ev: GEvent | null | undefined, taskId: string): boolean {
  const p = ev?.extendedProperties?.private;
  return !!p && p[APP_KEY] === "1" && p[TASK_KEY] === taskId;
}

export function appTaskId(ev: GEvent): string | null {
  const p = ev.extendedProperties?.private;
  return p && p[APP_KEY] === "1" && p[TASK_KEY] ? p[TASK_KEY] : null;
}

const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** A Google time → Israel date + "HH:MM" (time is null for all-day). */
export function toLocal(t: GTime | undefined): { date: string; time: string | null } | null {
  if (!t) return null;
  if (t.date) return { date: t.date, time: null };
  if (t.dateTime) {
    const d = new Date(t.dateTime);
    return { date: isoDate(d), time: timeFmt.format(d) };
  }
  return null;
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Wall-clock end of a task: date + start + duration, rolling over midnight. */
export function endOf(date: string, start: string, durationMin: number) {
  const total = toMin(start) + Math.max(5, durationMin);
  return { date: addDays(date, Math.floor(total / 1440)), time: fromMin(total % 1440) };
}

/** What a task should look like in Google. */
export function taskToEvent(task: Pick<Task, "id" | "title" | "notes" | "date" | "start_time" | "duration_min" | "category">) {
  const body: Record<string, unknown> = {
    summary: task.title,
    description: task.notes ?? "",
    extendedProperties: { private: { [APP_KEY]: "1", [TASK_KEY]: task.id } },
  };
  const color = categoryMeta(task.category)?.googleColor;
  if (color) body.colorId = color;
  const date = task.date!;
  if (task.start_time) {
    const start = task.start_time.slice(0, 5);
    const end = endOf(date, start, task.duration_min || 30);
    body.start = { dateTime: `${date}T${start}:00`, timeZone: TZ };
    body.end = { dateTime: `${end.date}T${end.time}:00`, timeZone: TZ };
  } else {
    body.start = { date };
    body.end = { date: addDays(date, 1) };
  }
  return body;
}

/** The task fields Google is allowed to change, read from an event the planner created. */
export function eventToTaskPatch(ev: GEvent, current: Pick<Task, "category" | "duration_min">): Partial<Task> {
  const s = toLocal(ev.start);
  const e = toLocal(ev.end);
  const patch: Partial<Task> = {
    title: ev.summary?.trim() || "(no title)",
    notes: ev.description ? ev.description : null,
  };
  if (s) {
    patch.date = s.date;
    patch.start_time = s.time;
    if (s.time && e?.time) {
      const mins = (new Date(ev.end!.dateTime!).getTime() - new Date(ev.start!.dateTime!).getTime()) / 60000;
      patch.duration_min = mins > 0 ? Math.round(mins) : current.duration_min;
    }
  }
  const fromColor = categoryFromGoogleColor(ev.colorId);
  if (ev.colorId && fromColor) patch.category = fromColor;
  return patch;
}

/** A fingerprint of everything that's mirrored in Google — if it changes, the app edited the task. */
export function taskSig(t: Pick<Task, "title" | "notes" | "date" | "start_time" | "duration_min" | "category">): string {
  return JSON.stringify([
    t.title,
    t.notes ?? "",
    t.date,
    t.start_time ? t.start_time.slice(0, 5) : null,
    t.start_time ? t.duration_min : null,
    t.category ?? null,
  ]);
}

/** Google event → the shape the Plan and Today pages draw. */
export function normalizeEvent(
  ev: GEvent,
  calendarId: string,
  source: CalEvent["source"],
): CalEvent | null {
  if (ev.status === "cancelled") return null;
  const s = toLocal(ev.start);
  const e = toLocal(ev.end);
  if (!s) return null;
  const allDay = !s.time;
  // Google all-day ends are exclusive: an event on the 5th ends on the 6th.
  const endDate = allDay ? addDays(e?.date ?? addDays(s.date, 1), -1) : (e?.date ?? s.date);
  const taskId = source === "main" ? appTaskId(ev) : null;
  const seriesKey = ev.recurringEventId ?? ev.id;
  const title = ev.summary?.trim() || "(busy)";
  return {
    id: ev.id,
    calendarId,
    title,
    date: s.date,
    endDate: endDate < s.date ? s.date : endDate,
    start: s.time,
    end: e?.time ?? null,
    allDay,
    location: ev.location ?? null,
    link: ev.htmlLink ?? null,
    seriesKey,
    recurring: !!ev.recurringEventId,
    taskId,
    readOnly: !taskId,
    source,
    colorId: ev.colorId ?? null,
  };
}
