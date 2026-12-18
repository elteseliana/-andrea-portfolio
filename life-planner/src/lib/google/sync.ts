/**
 * Two-way sync between your planner tasks and Google Calendar.
 *
 * Safety rules (tested in sync.test.ts):
 *  1. The planner only ever writes to your main calendar ("primary").
 *  2. It only changes or deletes an event when Google itself says the planner created it
 *     for that exact task (private marks lpApp=1 + lpTaskId=<task id>). Anything else is left alone.
 *  3. Updates and deletes send the event's version (etag). If the event changed in Google
 *     in the meantime, Google refuses, and the next sync takes Google's version instead.
 *  4. A task is only removed from the planner when Google clearly says its event was deleted
 *     (status "cancelled" or gone). Network errors stop the sync; they never count as deletes.
 */
import { eventIdFor, eventToTaskPatch, isOwnedBy, taskSig, taskToEvent, type GEvent } from "./events";
export { eventIdFor };
import type { Task } from "../types";

export const MAIN = "primary";

export class GoogleError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface GoogleCalendar {
  /** Every event the planner created in this calendar (any date). */
  listAppEvents(calendarId: string): Promise<GEvent[]>;
  /** One event, or null when Google says it doesn't exist (404 / 410). Deleted events come back with status "cancelled". */
  getEvent(calendarId: string, eventId: string): Promise<GEvent | null>;
  insert(calendarId: string, body: Record<string, unknown>): Promise<GEvent>;
  patch(calendarId: string, eventId: string, body: Record<string, unknown>, etag?: string): Promise<GEvent>;
  remove(calendarId: string, eventId: string, etag?: string): Promise<void>;
}

export interface PlannerStore {
  updateTask(id: string, patch: Partial<Task>): Promise<void>;
  deleteTask(id: string): Promise<void>;
  deleteOutbox(id: string): Promise<void>;
}

export type OutboxRow = { id: string; task_id: string; event_id: string };
export type SyncTask = Task & { updated_at?: string };
export type SyncResult = { created: number; updated: number; pulled: number; deletedInGoogle: number; removedTasks: number; skipped: number };


async function createFor(google: GoogleCalendar, task: Task): Promise<GEvent> {
  const id = eventIdFor(task.id);
  try {
    return await google.insert(MAIN, { id, ...taskToEvent(task) });
  } catch (e) {
    if (!(e instanceof GoogleError && e.status === 409)) throw e;
    // Already there (another device got there first, or it was taken off the calendar before).
    const existing = await google.getEvent(MAIN, id);
    if (!existing || !isOwnedBy(existing, task.id)) throw e;
    if (existing.status === "cancelled") {
      return google.patch(MAIN, id, { ...taskToEvent(task), status: "confirmed" }, existing.etag);
    }
    return existing;
  }
}

/** Should this task have a Google event? */
export const wantsEvent = (t: Task) => t.on_calendar && !!t.date;

const gone = (ev: GEvent | null) => !ev || ev.status === "cancelled";
const isConflict = (e: unknown) => e instanceof GoogleError && (e.status === 412 || e.status === 409);

export async function syncCalendar(opts: {
  google: GoogleCalendar;
  store: PlannerStore;
  tasks: SyncTask[];
  outbox: OutboxRow[];
}): Promise<SyncResult> {
  const { google, store, tasks, outbox } = opts;
  const r: SyncResult = { created: 0, updated: 0, pulled: 0, deletedInGoogle: 0, removedTasks: 0, skipped: 0 };

  // 1. Deletions made in the planner (queued so they work offline).
  for (const row of outbox) {
    const ev = await google.getEvent(MAIN, row.event_id);
    if (!gone(ev) && isOwnedBy(ev, row.task_id)) {
      try {
        await google.remove(MAIN, row.event_id, ev!.etag);
        r.deletedInGoogle++;
      } catch (e) {
        if (!isConflict(e) && !(e instanceof GoogleError && (e.status === 404 || e.status === 410))) throw e;
        r.skipped++; // changed in Google since — leave it
      }
    } else if (!gone(ev)) {
      r.skipped++; // not the planner's event: never touch it
    }
    await store.deleteOutbox(row.id);
  }

  // 2. Tasks.
  const linked = tasks.filter((t) => t.gcal_event_id);
  const byId = new Map<string, GEvent>();
  if (linked.length) {
    for (const ev of await google.listAppEvents(MAIN)) byId.set(ev.id, ev);
  }

  for (const task of tasks) {
    if (!task.gcal_event_id) {
      if (!wantsEvent(task)) continue;
      const ev = await createFor(google, task);
      await store.updateTask(task.id, { gcal_event_id: ev.id, gcal_etag: ev.etag ?? null, gcal_sig: taskSig(task) });
      r.created++;
      continue;
    }

    let ev: GEvent | null | undefined = byId.get(task.gcal_event_id);
    if (!ev) ev = await google.getEvent(MAIN, task.gcal_event_id);

    // Not the planner's event (should never happen) → unlink, never edit it.
    if (!gone(ev) && !isOwnedBy(ev, task.id)) {
      await store.updateTask(task.id, { gcal_event_id: null, gcal_etag: null, gcal_sig: null, on_calendar: false });
      r.skipped++;
      continue;
    }

    if (gone(ev)) {
      if (wantsEvent(task)) {
        // You deleted it in Google Calendar → delete it here too.
        await store.deleteTask(task.id);
        r.removedTasks++;
      } else {
        await store.updateTask(task.id, { gcal_event_id: null, gcal_etag: null, gcal_sig: null });
      }
      continue;
    }
    const event = ev!;

    // Taken off the calendar in the planner → delete the planner's own event.
    if (!wantsEvent(task)) {
      try {
        await google.remove(MAIN, event.id, event.etag);
        r.deletedInGoogle++;
        await store.updateTask(task.id, { gcal_event_id: null, gcal_etag: null, gcal_sig: null });
      } catch (e) {
        if (!isConflict(e)) throw e;
        r.skipped++;
      }
      continue;
    }

    const googleChanged = !!event.etag && event.etag !== task.gcal_etag;
    const appChanged = taskSig(task) !== task.gcal_sig;
    if (!googleChanged && !appChanged) continue;

    const googleWins =
      googleChanged &&
      (!appChanged || !task.updated_at || !event.updated || new Date(event.updated) >= new Date(task.updated_at));

    if (googleWins) {
      const patch = eventToTaskPatch(event, task);
      const merged = { ...task, ...patch };
      await store.updateTask(task.id, { ...patch, gcal_etag: event.etag ?? null, gcal_sig: taskSig(merged) });
      r.pulled++;
    } else {
      try {
        const updated = await google.patch(MAIN, event.id, taskToEvent(task), event.etag);
        await store.updateTask(task.id, { gcal_etag: updated.etag ?? null, gcal_sig: taskSig(task) });
        r.updated++;
      } catch (e) {
        if (!isConflict(e)) throw e;
        r.skipped++; // edited in Google a moment ago — next sync pulls it
      }
    }
  }
  return r;
}
