"use client";
import clsx from "clsx";
import { CalendarCheck2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/Sheet";
import { toast } from "@/components/Toast";
import { Button, Toggle } from "@/components/ui";
import { addDays, formatDay, friendlyDay, shortTime, todayISO } from "@/lib/dates";
import { newTask, useTasks } from "@/lib/tasks";
import type { Task } from "@/lib/types";
import { CategoryPicker } from "./CategoryPicker";

const DURATIONS = [15, 30, 45, 60, 90, 120];

/** Add or edit a task: day, time, length, colour. Timed tasks go to Google Calendar. */
export function TaskSheet({
  task,
  onClose,
  onSaved,
}: {
  task: Partial<Task> | null;
  onClose: () => void;
  onSaved?: (t: Partial<Task>) => void;
}) {
  return (
    <Sheet open={!!task} onClose={onClose} title={task?.id ? "Edit task" : "New task"}>
      {task && <TaskForm key={task.id ?? `${task.date}-${task.start_time}`} task={task} onClose={onClose} onSaved={onSaved} />}
    </Sheet>
  );
}

function TaskForm({ task, onClose, onSaved }: { task: Partial<Task>; onClose: () => void; onSaved?: (t: Partial<Task>) => void }) {
  const t = useTasks();
  const [title, setTitle] = useState(task.title ?? "");
  const [date, setDate] = useState<string | null>(task.date ?? todayISO());
  const [time, setTime] = useState(shortTime(task.start_time));
  const [duration, setDuration] = useState(task.duration_min ?? 60);
  const [category, setCategory] = useState(task.category ?? null);
  const [allDayOnCal, setAllDayOnCal] = useState(!!task.on_calendar && !task.start_time);

  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(todayISO(), n));
  const onCalendar = !!date && (!!time || allDayOnCal);

  function save() {
    if (!title.trim()) return toast("Give it a name first");
    const patch: Partial<Task> = {
      title: title.trim(),
      date,
      start_time: date && time ? time : null,
      duration_min: duration,
      category,
      on_calendar: onCalendar,
    };
    if (task.id) t.saveTask({ id: task.id, ...patch });
    else t.saveTask(newTask(patch));
    onSaved?.(patch);
    toast(
      date
        ? `${task.id ? "Saved" : "Added"} · ${friendlyDay(date)}${time ? ` ${time}` : ""}${onCalendar ? " · in Google Calendar" : ""}`
        : "Saved to your someday list",
    );
    onClose();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <input
        className="field text-[1.05rem]"
        dir="auto"
        autoFocus={!task.id}
        placeholder="What's the plan?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div>
        <p className="label">Day</p>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {days.map((d) => (
            <DayChip key={d} on={date === d} onClick={() => setDate(d)}>
              {d === todayISO() ? "Today" : formatDay(d, { month: undefined, day: "numeric" })}
            </DayChip>
          ))}
          <DayChip on={date === null} onClick={() => setDate(null)}>
            Someday
          </DayChip>
        </div>
        <input type="date" className="field mt-2" value={date ?? ""} onChange={(e) => setDate(e.target.value || null)} aria-label="Pick a date" />
      </div>

      {date && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="label">Time</p>
            <input type="time" step={300} className="field" value={time} onChange={(e) => setTime(e.target.value)} />
            {time && (
              <button type="button" className="mt-1 text-xs font-semibold text-muted underline" onClick={() => setTime("")}>
                Any time that day
              </button>
            )}
          </div>
          {time && (
            <div>
              <p className="label">How long</p>
              <select className="field" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {[...new Set([...DURATIONS, duration])].sort((a, b) => a - b).map((m) => (
                  <option key={m} value={m}>
                    {m < 60 ? `${m} min` : `${m / 60} h`.replace(".5 h", "½ h")}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div>
        <p className="label">Colour</p>
        <CategoryPicker value={category} onChange={setCategory} />
      </div>

      {date && !time && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-3.5 py-2.5">
          <span className="text-sm text-ink">Also put it in Google Calendar (all day)</span>
          <Toggle checked={allDayOnCal} onChange={setAllDayOnCal} label="Put in Google Calendar" />
        </div>
      )}
      {onCalendar && (
        <p className="flex items-center gap-1.5 text-xs text-blue-deep">
          <CalendarCheck2 size={14} /> Goes to your Google Calendar — edits sync both ways.
        </p>
      )}

      <div className="flex items-center gap-2 pt-1">
        <Button type="submit" className="flex-1">
          {task.id ? "Save" : "Add"}
        </Button>
        {task.id && (
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              const old = t.tasks.find((x) => x.id === task.id);
              t.removeTask(task.id!);
              toast(old?.gcal_event_id ? "Deleted — and removed from Google Calendar" : "Deleted");
              onClose();
            }}
          >
            <Trash2 size={16} /> Delete
          </Button>
        )}
      </div>
    </form>
  );
}

function DayChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "min-h-10 shrink-0 rounded-full px-3.5 text-sm font-semibold transition",
        on ? "bg-green-deep text-[#fffcf5]" : "border border-line bg-card text-ink",
      )}
    >
      {children}
    </button>
  );
}

