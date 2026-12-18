"use client";
import { useRows, useSave } from "./db";
import { eventIdFor } from "./google/events";
import type { Project, Task } from "./types";

export function useTasks() {
  const tasks = useRows<Task>("tasks", { order: [{ column: "sort" }, { column: "created_at" }] });
  const projects = useRows<Project>("projects", { order: [{ column: "created_at" }] });
  const t = useSave<Task>("tasks");
  const p = useSave<Project>("projects");
  const outbox = useSave<{ id: string; task_id: string; event_id: string }>("gcal_outbox");
  const all = tasks.data ?? [];

  /** Delete tasks. If one is in Google Calendar, its event is queued for deletion too (works offline). */
  function removeTask(ids: string | string[]) {
    const list = Array.isArray(ids) ? ids : [ids];
    const queued = all
      .filter((x) => list.includes(x.id) && (x.gcal_event_id || x.on_calendar))
      .map((x) => ({ task_id: x.id, event_id: x.gcal_event_id ?? eventIdFor(x.id) }));
    if (queued.length) outbox.save(queued);
    t.remove(list);
  }
  const byId = new Map((projects.data ?? []).map((x) => [x.id, x]));
  return {
    tasks: all,
    projects: (projects.data ?? []).filter((x) => !x.archived),
    project: (id: string | null) => (id ? byId.get(id) : undefined),
    loading: tasks.isLoading,
    saveTask: t.save,
    removeTask,
    /** Undo a delete. Its old Google link is dropped; sync puts it back in Google if needed. */
    restoreTask: (task: Task) => t.restore([{ ...task, gcal_event_id: null, gcal_etag: null, gcal_sig: null }]),
    saveProject: p.save,
    removeProject: p.remove,
  };
}

export function newTask(patch: Partial<Task>): Partial<Task> {
  return {
    title: "",
    notes: null,
    date: null,
    start_time: null,
    duration_min: 30,
    project_id: null,
    category: null,
    priority: false,
    done: false,
    done_at: null,
    on_calendar: false,
    gcal_event_id: null,
    sort: Date.now(),
    created_at: new Date().toISOString(),
    ...patch,
  };
}
