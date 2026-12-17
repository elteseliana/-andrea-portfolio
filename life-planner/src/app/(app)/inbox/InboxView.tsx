"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, CalendarPlus, FolderPlus, Inbox, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { AddTask, TaskRow } from "@/components/TaskRow";
import { toast } from "@/components/Toast";
import { Button, Card, Chip, EmptyState, PageHeader } from "@/components/ui";
import { addDays, friendlyDay, shortTime, todayISO } from "@/lib/dates";
import { useRows, useSave } from "@/lib/db";
import { newTask, useTasks } from "@/lib/tasks";
import type { InboxItem, Project } from "@/lib/types";

type Mode = "day" | "calendar" | "project";

/** "today", "tomorrow" or "Tue 22 Dec" — reads naturally inside a sentence. */
const onDay = (d: string) => {
  const f = friendlyDay(d);
  return f === "Today" || f === "Tomorrow" ? f.toLowerCase() : f;
};

export function InboxView() {
  const inbox = useRows<InboxItem>("inbox_items", { order: [{ column: "created_at", ascending: false }] });
  const { remove: removeItem } = useSave<InboxItem>("inbox_items");
  const t = useTasks();
  const items = inbox.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Inbox" emoji="🪶" subtitle="Everything you caught. Give each one a home." />

      {items.length === 0 && !inbox.isLoading ? (
        <Card tone="blush">
          <EmptyState
            tone="blush"
            icon={<Inbox size={22} />}
            title="Inbox zero"
            line="Type anything in the box at the top — “dentist Tue 4pm”, “email Rachel about the site” — and it lands here."
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((it) => (
              <InboxCard key={it.id} item={it} projects={t.projects} tasks={t} onDone={() => removeItem(it.id)} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Projects t={t} />
    </div>
  );
}

function InboxCard({
  item,
  projects,
  tasks,
  onDone,
}: {
  item: InboxItem;
  projects: Project[];
  tasks: ReturnType<typeof useTasks>;
  onDone: () => void;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [title, setTitle] = useState(item.parsed_title || item.text);
  const [date, setDate] = useState(item.parsed_date ?? todayISO());
  const [time, setTime] = useState(shortTime(item.parsed_time) || "16:00");
  const [duration, setDuration] = useState(60);
  const [newProject, setNewProject] = useState("");

  function finish(msg: string) {
    onDone();
    toast(msg);
  }

  function toDay() {
    tasks.saveTask(newTask({ title, date }));
    finish(`Added for ${onDay(date)}`);
  }
  function toCalendar() {
    tasks.saveTask(newTask({ title, date, start_time: time, duration_min: duration, on_calendar: true }));
    finish(`Scheduled ${onDay(date)} at ${time}`);
  }
  function toProject(p: { id?: string; name: string }) {
    let id = p.id;
    if (!id) id = tasks.saveProject({ name: p.name, archived: false, created_at: new Date().toISOString() })[0].id;
    tasks.saveTask(newTask({ title, project_id: id }));
    finish(`Filed under ${p.name}`);
  }

  const quickDays = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(todayISO(), n)).slice(0, 5);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
      className="card p-4"
    >
      <div className="flex items-start gap-2">
        <p dir="auto" className="min-w-0 flex-1 pt-1 text-[0.98rem] text-ink">
          {item.text}
        </p>
        <button aria-label="Delete" onClick={onDone} className="grid size-9 place-items-center rounded-full text-faint hover:bg-blush-soft hover:text-blush-deep">
          <Trash2 size={16} />
        </button>
      </div>
      {item.parsed_date && (
        <Chip className="mt-1.5 bg-sage-soft text-sage-deep">
          <CalendarClock size={12} /> {friendlyDay(item.parsed_date)}
          {item.parsed_time && ` · ${shortTime(item.parsed_time)}`}
        </Chip>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2">
        <ModeBtn tone="sage" active={mode === "day"} onClick={() => setMode(mode === "day" ? null : "day")} icon={<CalendarPlus size={16} />}>
          Task on a day
        </ModeBtn>
        <ModeBtn tone="sky" active={mode === "calendar"} onClick={() => setMode(mode === "calendar" ? null : "calendar")} icon={<CalendarClock size={16} />}>
          Calendar
        </ModeBtn>
        <ModeBtn tone="lavender" active={mode === "project"} onClick={() => setMode(mode === "project" ? null : "project")} icon={<FolderPlus size={16} />}>
          Project
        </ModeBtn>
      </div>

      <AnimatePresence initial={false}>
        {mode && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3 border-t border-line pt-3">
              <div>
                <label className="label" htmlFor={`t-${item.id}`}>Title</label>
                <input id={`t-${item.id}`} className="field" dir="auto" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>

              {(mode === "day" || mode === "calendar") && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {quickDays.map((d) => (
                      <button
                        key={d}
                        onClick={() => setDate(d)}
                        className={clsx(
                          "min-h-9 rounded-full px-3 text-xs font-semibold",
                          d === date ? "bg-sage-deep text-white" : "bg-mist text-ink",
                        )}
                      >
                        {friendlyDay(d).replace(/ \d+ \w+$/, "")}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">Day</label>
                      <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
                    </div>
                    {mode === "calendar" && (
                      <div>
                        <label className="label">Time</label>
                        <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
                      </div>
                    )}
                  </div>
                </>
              )}

              {mode === "calendar" && (
                <>
                  <div className="flex gap-1.5">
                    {[30, 60, 90, 120].map((m) => (
                      <button
                        key={m}
                        onClick={() => setDuration(m)}
                        className={clsx("min-h-9 flex-1 rounded-full text-xs font-semibold", m === duration ? "bg-sage-deep text-white" : "bg-mist")}
                      >
                        {m < 60 ? `${m} min` : `${m / 60} h`}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted">It&apos;ll go into your Google Calendar as soon as sync is switched on (Phase 2).</p>
                </>
              )}

              {mode === "project" ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {projects.map((p) => (
                      <button key={p.id} dir="auto" onClick={() => toProject(p)} className="min-h-9 rounded-full bg-mist px-3 text-sm font-medium hover:bg-sage-soft">
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newProject.trim()) toProject({ name: newProject.trim() });
                    }}
                  >
                    <input className="field" dir="auto" placeholder="New project…" value={newProject} onChange={(e) => setNewProject(e.target.value)} />
                    <Button type="submit" disabled={!newProject.trim()}>
                      <Plus size={16} /> File
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setMode(null)}>
                    <X size={16} /> Cancel
                  </Button>
                  <Button onClick={mode === "day" ? toDay : toCalendar} disabled={!title.trim()}>
                    {mode === "day" ? "Add task" : "Schedule"}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

const MODE_TONE: Record<"sage" | "sky" | "lavender", { on: string; off: string }> = {
  sage: { on: "bg-sage-deep text-white", off: "bg-sage-soft text-sage-deep" },
  sky: { on: "bg-sky-deep text-white", off: "bg-sky-soft text-sky-deep" },
  lavender: { on: "bg-lavender-deep text-white", off: "bg-lavender-soft text-lavender-deep" },
};

function ModeBtn({
  tone,
  active,
  onClick,
  icon,
  children,
}: {
  tone: keyof typeof MODE_TONE;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[0.75rem] font-semibold leading-tight transition sm:flex-row sm:gap-1.5 sm:text-[0.8rem]",
        active ? MODE_TONE[tone].on : MODE_TONE[tone].off,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function Projects({ t }: { t: ReturnType<typeof useTasks> }) {
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  return (
    <section>
      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="title-serif text-2xl">Projects</h2>
        <Button size="sm" variant="soft" onClick={() => setAdding((a) => !a)}>
          <Plus size={14} /> New project
        </Button>
      </div>
      {adding && (
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            t.saveProject({ name: name.trim(), archived: false, created_at: new Date().toISOString() });
            setName("");
            setAdding(false);
          }}
        >
          <input autoFocus className="field" dir="auto" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit">Add</Button>
        </form>
      )}
      {t.projects.length === 0 ? (
        <Card tone="lavender">
          <EmptyState tone="lavender" icon={<FolderPlus size={22} />} title="No projects yet" line="Group related tasks — “Bread Club website”, “Bagrut prep” — and file Inbox thoughts into them." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {t.projects.map((p) => {
            const list = t.tasks.filter((x) => x.project_id === p.id && !x.done);
            const done = t.tasks.filter((x) => x.project_id === p.id && x.done).length;
            return (
              <Card
                key={p.id}
                tone="lavender"
                title={<span dir="auto">{p.name}</span>}
                action={
                  <span className="flex items-center gap-1">
                    <span className="text-xs text-muted">{done} done</span>
                    <button
                      aria-label="Archive project"
                      className="grid size-8 place-items-center rounded-full text-faint hover:bg-mist"
                      onClick={() => {
                        t.saveProject({ id: p.id, archived: true });
                        toast(`Archived ${p.name}`, { label: "Undo", run: () => t.saveProject({ id: p.id, archived: false }) });
                      }}
                    >
                      <X size={15} />
                    </button>
                  </span>
                }
              >
                <ul>
                  <AnimatePresence initial={false}>
                    {list.map((x) => (
                      <TaskRow key={x.id} task={x} showDate onChange={(patch) => t.saveTask({ id: x.id, ...patch })} onDelete={() => t.removeTask(x.id)} />
                    ))}
                  </AnimatePresence>
                </ul>
                <AddTask onAdd={(title) => t.saveTask(newTask({ title, project_id: p.id }))} />
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
