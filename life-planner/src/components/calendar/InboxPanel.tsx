"use client";
import { useDroppable } from "@dnd-kit/core";
import clsx from "clsx";
import { CalendarPlus, GripVertical, Inbox } from "lucide-react";
import { friendlyDay, shortTime } from "@/lib/dates";
import type { InboxItem, Task } from "@/lib/types";
import { Draggable } from "./Blocks";

/** Inbox + someday tasks, ready to drag onto the calendar (or tap to schedule). */
export function InboxPanel({
  inbox,
  someday,
  onScheduleInbox,
  onScheduleTask,
  hint,
}: {
  inbox: InboxItem[];
  someday: Task[];
  onScheduleInbox: (i: InboxItem) => void;
  onScheduleTask: (t: Task) => void;
  hint: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "unscheduled", data: { type: "unscheduled" } });
  const empty = !inbox.length && !someday.length;
  return (
    <div ref={setNodeRef} className={clsx("card tone-rose p-4", isOver && "ring-2 ring-rose/50")}>
      <h2 className="mb-1 flex items-center gap-2 text-[0.98rem] font-semibold text-ink">
        <span className="grid size-8 place-items-center rounded-full bg-rose-soft text-rose-deep">
          <Inbox size={15} />
        </span>
        To schedule
      </h2>
      <p className="mb-3 text-xs text-muted">{hint}</p>
      {empty && <p className="py-3 text-center text-sm text-muted">All sorted — nothing waiting.</p>}

      {inbox.length > 0 && <p className="label">Inbox</p>}
      <ul className="space-y-1.5">
        {inbox.map((i) => (
          <li key={i.id}>
            <Row
              id={`inbox:${i.id}`}
              data={{ kind: "inbox", id: i.id, title: i.parsed_title || i.text, duration: 60, hasTime: false }}
              title={i.parsed_title || i.text}
              meta={i.parsed_date ? `${friendlyDay(i.parsed_date)}${i.parsed_time ? ` · ${shortTime(i.parsed_time)}` : ""}` : null}
              onSchedule={() => onScheduleInbox(i)}
            />
          </li>
        ))}
      </ul>

      {someday.length > 0 && <p className="label mt-3">Someday tasks</p>}
      <ul className="space-y-1.5">
        {someday.map((t) => (
          <li key={t.id}>
            <Row
              id={`task:${t.id}`}
              data={{ kind: "task", id: t.id, title: t.title, duration: t.duration_min || 30, hasTime: false }}
              title={t.title}
              meta={null}
              onSchedule={() => onScheduleTask(t)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  id,
  data,
  title,
  meta,
  onSchedule,
}: {
  id: string;
  data: Parameters<typeof Draggable>[0]["data"];
  title: string;
  meta: string | null;
  onSchedule: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-line bg-card pr-1 shadow-sm">
      <Draggable id={id} data={data} className="flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-1.5 py-1.5 pl-1.5 active:cursor-grabbing">
        <GripVertical size={15} className="shrink-0 text-faint" />
        <span className="min-w-0">
          <span dir="auto" className="block truncate text-sm text-ink">
            {title}
          </span>
          {meta && <span className="block text-[0.7rem] text-green-deep">{meta}</span>}
        </span>
      </Draggable>
      <button onClick={onSchedule} aria-label={`Schedule ${title}`} className="grid size-9 shrink-0 place-items-center rounded-full text-blue-deep hover:bg-blue-soft">
        <CalendarPlus size={17} />
      </button>
    </div>
  );
}
