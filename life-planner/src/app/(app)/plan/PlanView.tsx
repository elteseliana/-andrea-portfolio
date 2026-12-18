"use client";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import clsx from "clsx";
import { CalendarX2, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { DragData } from "@/components/calendar/Blocks";
import { EventSheet } from "@/components/calendar/EventSheet";
import { InboxPanel } from "@/components/calendar/InboxPanel";
import { MonthGrid, WeekAgenda, monthDates } from "@/components/calendar/MonthGrid";
import { TaskSheet } from "@/components/calendar/TaskSheet";
import { GRID, TimeGrid } from "@/components/calendar/TimeGrid";
import { toast } from "@/components/Toast";
import { PageHeader } from "@/components/ui";
import { runSync, useCalendarEvents, useEventCategories, useShabbat, useSyncStatus } from "@/lib/calendar";
import { CATEGORIES } from "@/lib/categories";
import { addDays, formatDay, friendlyDay, todayISO, weekday } from "@/lib/dates";
import { useRows, useSave } from "@/lib/db";
import { buildItems, fromMin, type PlanItem } from "@/lib/planItems";
import { newTask, useTasks } from "@/lib/tasks";
import type { CalEvent, InboxItem, Task } from "@/lib/types";
import { useIsWide } from "@/lib/useMedia";
import { useQueryClient } from "@tanstack/react-query";

type View = "day" | "week" | "month";
const VIEWS: View[] = ["day", "week", "month"];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

const weekStart = (d: string) => addDays(d, -weekday(d));
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

export function PlanView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const wide = useIsWide();
  const qc = useQueryClient();

  const view: View = VIEWS.includes(params.get("view") as View) ? (params.get("view") as View) : wide ? "week" : "day";
  const cursor = ISO.test(params.get("d") ?? "") ? params.get("d")! : todayISO();
  const go = (v: View, d: string) => router.replace(`${pathname}?view=${v}&d=${d}`, { scroll: false });

  const dates =
    view === "day" ? [cursor] : view === "week" ? range(weekStart(cursor), 7) : monthDates(cursor.slice(0, 7));
  const from = dates[0];
  const to = dates[dates.length - 1];

  const cal = useCalendarEvents(from, to);
  const sync = useSyncStatus();
  const cats = useEventCategories();
  const shabbat = useShabbat();
  const t = useTasks();
  const inbox = useRows<InboxItem>("inbox_items", { order: [{ column: "created_at", ascending: false }] }).data ?? [];
  const { remove: removeInbox } = useSave<InboxItem>("inbox_items");

  const items = buildItems(cal.events, t.tasks, (e: CalEvent) => cats.categoryOf(e));
  const someday = t.tasks.filter((x) => !x.date && !x.done);

  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [fromInbox, setFromInbox] = useState<string | null>(null);
  const [event, setEvent] = useState<CalEvent | null>(null);
  const [dragging, setDragging] = useState<DragData | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const open = (it: PlanItem) => (it.kind === "task" ? setEditing(it.task!) : setEvent(it.event!));
  const step = (n: number) =>
    go(
      view,
      view === "day"
        ? addDays(cursor, n)
        : view === "week"
          ? addDays(cursor, 7 * n)
          : `${shiftMonth(cursor.slice(0, 7), n)}-01`,
    );

  function onDragStart(e: DragStartEvent) {
    setDragging((e.active.data.current as DragData) ?? null);
  }

  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const a = e.active.data.current as DragData | undefined;
    const o = e.over?.data.current as { type: string; date?: string; startHour?: number } | undefined;
    if (!a || !o) return;

    if (o.type === "unscheduled") {
      if (a.kind === "task") {
        t.saveTask({ id: a.id, date: null, start_time: null });
        toast("Moved to someday");
      }
      return;
    }

    const date = o.date!;
    let time: string | null | undefined; // undefined = keep the task's time
    if (o.type === "timed") {
      const col = document.querySelector<HTMLElement>(`[data-col="${date}"]`);
      const top = e.active.rect.current.translated?.top;
      if (!col || top == null) return;
      const mins = (o.startHour ?? GRID.startHour) * 60 + ((top - col.getBoundingClientRect().top) / GRID.hourPx) * 60;
      time = fromMin(Math.min(1440 - 15, Math.max(0, Math.round(mins / 15) * 15)));
    } else if (e.over?.id.toString().startsWith("allday:")) {
      time = null;
    }

    if (a.kind === "inbox") {
      t.saveTask(newTask({ title: a.title, date, start_time: time ?? null, duration_min: 60, on_calendar: !!time }));
      removeInbox(a.id);
      toast(`Scheduled ${friendlyDay(date)}${time ? ` at ${time}` : ""}`);
      return;
    }
    const task = t.tasks.find((x) => x.id === a.id);
    if (!task) return;
    const patch: Partial<Task> = { date };
    if (time !== undefined) {
      patch.start_time = time;
      if (time) patch.on_calendar = true;
    }
    if (task.date === date && (time === undefined || (task.start_time ?? "").slice(0, 5) === (time ?? ""))) return;
    t.saveTask({ id: task.id, ...patch });
    const when = time ?? (time === undefined && task.start_time ? task.start_time.slice(0, 5) : null);
    toast(`Moved to ${friendlyDay(date)}${when ? ` ${when}` : ""}${task.on_calendar || time ? " · Google updated" : ""}`);
  }

  const title =
    view === "day"
      ? formatDay(cursor, { weekday: "long", month: "long" })
      : view === "week"
        ? `${formatDay(from, { weekday: undefined })} – ${formatDay(to, { weekday: undefined })}`
        : formatDay(`${cursor.slice(0, 7)}-15`, { weekday: undefined, day: undefined, month: "long", year: "numeric" });

  const hint = wide ? "Drag onto a day or time, or tap the calendar icon." : "Tap the calendar icon to give it a day — or press and hold to drag.";

  return (
    <DndContext sensors={sensors} collisionDetection={collide} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <PageHeader
        title="Plan"
        subtitle="Your calendar and tasks together."
        action={
          <button
            onClick={() => runSync(qc).then(() => qc.invalidateQueries({ queryKey: ["gcal"] }))}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-xs font-semibold text-muted shadow-sm"
            aria-label="Sync with Google Calendar now"
          >
            <RefreshCw size={14} className={clsx(sync?.running && "animate-spin")} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        }
      />

      {/* toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <div className="flex rounded-full border border-line bg-card p-1 shadow-sm" role="tablist" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => go(v, cursor)}
              className={clsx(
                "min-h-9 rounded-full px-3 text-sm font-semibold capitalize transition sm:px-3.5",
                view === v ? "bg-green-deep text-[#fffcf5]" : "text-muted",
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <IconBtn label="Back" onClick={() => step(-1)}>
            <ChevronLeft size={18} />
          </IconBtn>
          <button onClick={() => go(view, todayISO())} className="min-h-10 rounded-full border border-line bg-card px-3 text-sm font-semibold text-ink shadow-sm sm:px-3.5">
            Today
          </button>
          <IconBtn label="Forward" onClick={() => step(1)}>
            <ChevronRight size={18} />
          </IconBtn>
        </div>
      </div>
      <h2 className="title-serif mb-2 text-[1.6rem] leading-tight text-ink">{title}</h2>

      <Legend />
      <Status connected={cal.connected} error={cal.error ?? (sync && !sync.ok ? sync.message ?? null : null)} reason={cal.reason ?? sync?.message} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          {view === "month" ? (
            <MonthGrid month={cursor.slice(0, 7)} dates={dates} items={items} shabbat={shabbat} onPickDay={(d) => go("day", d)} />
          ) : view === "week" && !wide ? (
            <WeekAgenda
              dates={dates}
              items={items}
              shabbat={shabbat}
              onOpen={open}
              onAdd={(d) => setEditing({ date: d })}
              onPickDay={(d) => go("day", d)}
            />
          ) : (
            <TimeGrid
              dates={dates}
              items={items}
              shabbat={shabbat}
              onOpen={open}
              onSlot={(d, time) => setEditing({ date: d, start_time: time, duration_min: 60, on_calendar: true })}
              onPickDay={(d) => go("day", d)}
            />
          )}
          {cal.loading && <p className="mt-2 text-xs text-muted">Loading your calendar…</p>}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <InboxPanel
            inbox={inbox}
            someday={someday}
            hint={hint}
            onScheduleInbox={(i) => {
              setFromInbox(i.id);
              setEditing({
                title: i.parsed_title || i.text,
                date: i.parsed_date ?? (view === "day" ? cursor : todayISO()),
                start_time: i.parsed_time,
                duration_min: 60,
              });
            }}
            onScheduleTask={(x) => setEditing({ ...x, date: view === "day" ? cursor : todayISO() })}
          />
        </aside>
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <div className="max-w-56 rounded-xl border border-green-deep/30 bg-card px-3 py-2 text-sm font-semibold text-ink shadow-[var(--shadow-lift)]" dir="auto">
            {dragging.title}
          </div>
        )}
      </DragOverlay>

      <TaskSheet
        task={editing}
        onClose={() => {
          setEditing(null);
          setFromInbox(null);
        }}
        onSaved={() => fromInbox && removeInbox(fromInbox)}
      />
      <EventSheet event={event} onClose={() => setEvent(null)} />
    </DndContext>
  );
}

function shiftMonth(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-label={label} onClick={onClick} className="grid size-10 place-items-center rounded-full border border-line bg-card text-ink shadow-sm">
      {children}
    </button>
  );
}

function Legend() {
  return (
    <div className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
      {CATEGORIES.map((c) => (
        <span key={c.id} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold" style={{ background: c.fill, color: c.text }}>
          <span className="size-2 rounded-full" style={{ background: c.edge }} />
          {c.label}
        </span>
      ))}
    </div>
  );
}

function Status({ connected, error, reason }: { connected: boolean; error: string | null; reason?: string }) {
  if (!connected) {
    return (
      <div className="card tone-blue mb-3 flex items-start gap-3 p-3.5 text-sm">
        <CalendarX2 size={18} className="mt-0.5 shrink-0 text-blue-deep" />
        <p className="text-ink">
          Google Calendar isn&apos;t connected{reason ? ` (${reason})` : ""}. Sign out in <b>Settings</b> and sign in again with Google to connect it. Your
          tasks still work.
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <p className="mb-3 rounded-2xl border border-rose/40 bg-rose-soft px-3.5 py-2 text-sm text-rose-deep">
        Couldn&apos;t reach Google Calendar just now — showing what&apos;s saved. ({error})
      </p>
    );
  }
  return null;
}
