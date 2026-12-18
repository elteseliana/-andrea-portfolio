import { describe, expect, it } from "vitest";
import { APP_KEY, TASK_KEY, normalizeEvent, taskSig, taskToEvent, type GEvent } from "./events";
import { GoogleError, MAIN, eventIdFor, syncCalendar, type GoogleCalendar, type OutboxRow, type SyncTask } from "./sync";

/** An in-memory Google Calendar that records every write. */
function fakeGoogle(initial: GEvent[] = []) {
  const events = new Map(initial.map((e) => [e.id, { ...e }]));
  const writes: string[] = [];
  let n = 0;
  const bump = (e: GEvent) => ({ ...e, etag: `"e${++n}"`, updated: new Date(Date.now() + n).toISOString() });
  const g: GoogleCalendar = {
    async listAppEvents(cal) {
      expect(cal).toBe(MAIN);
      return [...events.values()].filter((e) => e.extendedProperties?.private?.[APP_KEY] === "1");
    },
    async getEvent(_c, id) {
      return events.get(id) ?? null;
    },
    async insert(cal, body) {
      expect(cal).toBe(MAIN);
      const id = String(body.id);
      if (events.has(id)) throw new GoogleError(409, "duplicate");
      const ev = bump({ ...(body as GEvent), id, status: "confirmed" });
      events.set(id, ev);
      writes.push(`insert ${id}`);
      return ev;
    },
    async patch(cal, id, body, etag) {
      expect(cal).toBe(MAIN);
      const cur = events.get(id)!;
      if (etag && cur.etag !== etag) throw new GoogleError(412, "precondition");
      const ev = bump({ ...cur, ...(body as GEvent) });
      events.set(id, ev);
      writes.push(`patch ${id}`);
      return ev;
    },
    async remove(cal, id, etag) {
      expect(cal).toBe(MAIN);
      const cur = events.get(id)!;
      if (etag && cur.etag !== etag) throw new GoogleError(412, "precondition");
      events.set(id, { ...cur, status: "cancelled" });
      writes.push(`delete ${id}`);
    },
  };
  return { g, events, writes };
}

function fakeStore(tasks: SyncTask[]) {
  const rows = new Map(tasks.map((t) => [t.id, { ...t }]));
  const deletedOutbox: string[] = [];
  return {
    rows,
    deletedOutbox,
    store: {
      async updateTask(id: string, patch: Partial<SyncTask>) {
        rows.set(id, { ...rows.get(id)!, ...patch });
      },
      async deleteTask(id: string) {
        rows.delete(id);
      },
      async deleteOutbox(id: string) {
        deletedOutbox.push(id);
      },
    },
  };
}

const T1 = "11111111-2222-3333-4444-555555555555";
const task = (p: Partial<SyncTask> = {}): SyncTask => ({
  id: T1,
  title: "Study for maths test",
  notes: null,
  date: "2026-12-22",
  start_time: "16:00:00",
  duration_min: 60,
  project_id: null,
  category: "school",
  priority: false,
  done: false,
  done_at: null,
  on_calendar: true,
  gcal_event_id: null,
  gcal_etag: null,
  gcal_sig: null,
  sort: 0,
  ...p,
});

/** Someone else's event in her calendar — the planner must never touch it. */
const herOwn: GEvent = {
  id: "routine1",
  etag: '"r1"',
  summary: "Morning run",
  start: { dateTime: "2026-12-22T06:00:00+02:00" },
  end: { dateTime: "2026-12-22T07:00:00+02:00" },
  recurringEventId: "routineSeries",
};

async function run(google: ReturnType<typeof fakeGoogle>, st: ReturnType<typeof fakeStore>, outbox: OutboxRow[] = []) {
  return syncCalendar({ google: google.g, store: st.store, tasks: [...st.rows.values()], outbox });
}

describe("calendar sync", () => {
  it("creates a timed planner task in Google, tagged as the planner's, in Israel time", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    const r = await run(google, st);
    expect(r.created).toBe(1);
    const id = eventIdFor(T1);
    const ev = google.events.get(id)!;
    expect(ev.extendedProperties?.private).toEqual({ [APP_KEY]: "1", [TASK_KEY]: T1 });
    expect(ev.start).toEqual({ dateTime: "2026-12-22T16:00:00", timeZone: "Asia/Jerusalem" });
    expect(ev.end).toEqual({ dateTime: "2026-12-22T17:00:00", timeZone: "Asia/Jerusalem" });
    expect(ev.colorId).toBe("9");
    expect(st.rows.get(T1)!.gcal_event_id).toBe(id);
  });

  it("never creates the same event twice, even if two devices sync at once", async () => {
    const google = fakeGoogle();
    const a = fakeStore([task()]);
    const b = fakeStore([task()]);
    await Promise.all([run(google, a), run(google, b)]);
    expect(google.writes.filter((w) => w.startsWith("insert"))).toHaveLength(1);
    expect(google.events.size).toBe(1);
  });

  it("is quiet when nothing changed", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    google.writes.length = 0;
    await run(google, st);
    await run(google, st);
    expect(google.writes).toEqual([]);
  });

  it("pushes an edit made in the planner", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    st.rows.set(T1, { ...st.rows.get(T1)!, start_time: "18:30:00", title: "Maths revision" });
    const r = await run(google, st);
    expect(r.updated).toBe(1);
    const ev = google.events.get(eventIdFor(T1))!;
    expect(ev.summary).toBe("Maths revision");
    expect(ev.start?.dateTime).toBe("2026-12-22T18:30:00");
  });

  it("pulls an edit made in Google Calendar back into the task", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    const id = eventIdFor(T1);
    const ev = google.events.get(id)!;
    google.events.set(id, {
      ...ev,
      etag: '"moved"',
      summary: "Maths with Noa",
      start: { dateTime: "2026-12-23T09:00:00+02:00" },
      end: { dateTime: "2026-12-23T10:30:00+02:00" },
    });
    const r = await run(google, st);
    expect(r.pulled).toBe(1);
    const t = st.rows.get(T1)!;
    expect([t.title, t.date, t.start_time, t.duration_min]).toEqual(["Maths with Noa", "2026-12-23", "09:00", 90]);
    google.writes.length = 0;
    await run(google, st);
    expect(google.writes).toEqual([]); // no ping-pong
  });

  it("deleting the event in Google deletes the task", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    const id = eventIdFor(T1);
    google.events.set(id, { ...google.events.get(id)!, status: "cancelled" });
    const r = await run(google, st);
    expect(r.removedTasks).toBe(1);
    expect(st.rows.has(T1)).toBe(false);
  });

  it("a network error never counts as a delete", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    google.g.listAppEvents = async () => [];
    google.g.getEvent = async () => {
      throw new GoogleError(503, "backend error");
    };
    await expect(run(google, st)).rejects.toThrow();
    expect(st.rows.has(T1)).toBe(true);
  });

  it("unscheduling a task removes only its own event", async () => {
    const google = fakeGoogle([herOwn]);
    const st = fakeStore([task()]);
    await run(google, st);
    st.rows.set(T1, { ...st.rows.get(T1)!, on_calendar: false, date: null, start_time: null });
    const r = await run(google, st);
    expect(r.deletedInGoogle).toBe(1);
    expect(google.writes.at(-1)).toBe(`delete ${eventIdFor(T1)}`);
    expect(google.events.get("routine1")).toEqual(herOwn);
    expect(st.rows.get(T1)!.gcal_event_id).toBeNull();
  });

  it("deleting a task in the planner (outbox) deletes its event — and refuses anything that isn't the planner's", async () => {
    const google = fakeGoogle([herOwn]);
    const st = fakeStore([task()]);
    await run(google, st);
    const outbox: OutboxRow[] = [
      { id: "o1", task_id: T1, event_id: eventIdFor(T1) },
      // A bad row pointing at her own routine event: must be ignored.
      { id: "o2", task_id: T1, event_id: "routine1" },
      // Right event, wrong task: ignored.
      { id: "o3", task_id: "99999999-0000-0000-0000-000000000000", event_id: eventIdFor(T1) },
    ];
    st.rows.delete(T1);
    google.writes.length = 0;
    await run(google, st, outbox);
    expect(google.writes).toEqual([`delete ${eventIdFor(T1)}`]);
    expect(google.events.get("routine1")).toEqual(herOwn);
    expect(st.deletedOutbox).toEqual(["o1", "o2", "o3"]);
  });

  it("never edits an event that isn't tagged for this task", async () => {
    const google = fakeGoogle([herOwn]);
    const st = fakeStore([task({ gcal_event_id: "routine1", gcal_etag: '"old"', gcal_sig: "x" })]);
    const r = await run(google, st);
    expect(google.writes).toEqual([]);
    expect(google.events.get("routine1")).toEqual(herOwn);
    expect(r.skipped).toBe(1);
    expect(st.rows.get(T1)!.gcal_event_id).toBeNull();
  });

  it("if both sides changed, the newer edit wins and a stale write is refused by Google", async () => {
    const google = fakeGoogle();
    const st = fakeStore([task()]);
    await run(google, st);
    const id = eventIdFor(T1);
    // Planner edit made yesterday, Google edit made now → Google wins.
    st.rows.set(T1, { ...st.rows.get(T1)!, title: "Planner title", updated_at: "2026-12-01T10:00:00Z" });
    google.events.set(id, { ...google.events.get(id)!, etag: '"g2"', summary: "Google title", updated: "2026-12-17T10:00:00Z" });
    await run(google, st);
    expect(st.rows.get(T1)!.title).toBe("Google title");
    expect(google.events.get(id)!.summary).toBe("Google title");
  });

  it("all-day tasks become all-day events", () => {
    const body = taskToEvent(task({ start_time: null }));
    expect(body.start).toEqual({ date: "2026-12-22" });
    expect(body.end).toEqual({ date: "2026-12-23" });
  });

  it("late tasks roll over midnight", () => {
    const body = taskToEvent(task({ start_time: "23:30", duration_min: 90 }));
    expect(body.end).toEqual({ dateTime: "2026-12-23T01:00:00", timeZone: "Asia/Jerusalem" });
  });

  it("family and other calendars are always read-only; her own events too", () => {
    const fam = normalizeEvent({ ...herOwn, extendedProperties: { private: { [APP_KEY]: "1", [TASK_KEY]: T1 } } }, "fam", "family")!;
    expect(fam.readOnly).toBe(true);
    expect(fam.taskId).toBeNull();
    const own = normalizeEvent(herOwn, MAIN, "main")!;
    expect(own.readOnly).toBe(true);
    expect([own.date, own.start, own.end, own.seriesKey]).toEqual(["2026-12-22", "06:00", "07:00", "routineSeries"]);
  });

  it("signature ignores seconds in times", () => {
    expect(taskSig(task({ start_time: "16:00:00" }))).toBe(taskSig(task({ start_time: "16:00" })));
  });
});
