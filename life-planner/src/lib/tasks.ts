"use client";
import { useRows, useSave } from "./db";
import type { Project, Task } from "./types";

export function useTasks() {
  const tasks = useRows<Task>("tasks", { order: [{ column: "sort" }, { column: "created_at" }] });
  const projects = useRows<Project>("projects", { order: [{ column: "created_at" }] });
  const t = useSave<Task>("tasks");
  const p = useSave<Project>("projects");
  const byId = new Map((projects.data ?? []).map((x) => [x.id, x]));
  return {
    tasks: tasks.data ?? [],
    projects: (projects.data ?? []).filter((x) => !x.archived),
    project: (id: string | null) => (id ? byId.get(id) : undefined),
    loading: tasks.isLoading,
    saveTask: t.save,
    removeTask: t.remove,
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
