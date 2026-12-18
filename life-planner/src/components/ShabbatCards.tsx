"use client";
import { Flame, Moon, Sparkles } from "lucide-react";
import { useState } from "react";
import { AddTask, TaskRow } from "@/components/TaskRow";
import { Card } from "@/components/ui";
import { useSettings } from "@/lib/db";
import { addDays, formatDay, todayISO, weekday } from "@/lib/dates";
import { currentWindow, nextWindow, type QuietWindow } from "@/lib/shabbat";
import { newTask, useTasks } from "@/lib/tasks";
import type { PlanItem } from "@/lib/planItems";

/** Soft banner while it's Shabbat / Yom Tov (Shabbat mode on). */
export function ShabbatBanner({ windows }: { windows: QuietWindow[] }) {
  const { settings } = useSettings();
  const [now] = useState(() => new Date());
  const w = currentWindow(windows, now);
  if (!settings.shabbat_mode || !w) return null;
  return (
    <section className="card tone-gold relative overflow-hidden p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-gold-soft text-gold-deep">
          <Moon size={20} />
        </span>
        <div>
          <p className="font-script text-[2rem] leading-none text-gold-deep">{w.title.startsWith("Shabbat") ? "Shabbat Shalom" : "Chag Sameach"}</p>
          <p className="mt-1 text-sm text-muted">
            Shabbat mode is on — no reminders until {w.havdalah} {formatDay(w.end.slice(0, 10), { weekday: "long", day: undefined, month: undefined })}.
          </p>
        </div>
      </div>
    </section>
  );
}

/** On Fridays (and the day before Yom Tov): candle lighting + get Sunday ready. */
export function PrepForSunday({ windows, sundayItems }: { windows: QuietWindow[]; sundayItems: PlanItem[] }) {
  const today = todayISO();
  const t = useTasks();
  const w = nextWindow(windows);
  const isFriday = weekday(today) === 5;
  const erev = w?.date === today;
  if (!isFriday && !erev) return null;

  const sunday = addDays(today, isFriday ? 2 : 1);
  const sundayTasks = t.tasks.filter((x) => x.date === sunday);
  const events = sundayItems.filter((i) => i.kind === "event");

  return (
    <Card
      tone="gold"
      icon={<Sparkles size={15} />}
      title={isFriday ? "Prep for Sunday" : `Before ${w?.title ?? "Yom Tov"}`}
      action={
        w?.date === today && (
          <span className="inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-gold-deep">
            <Flame size={12} /> Candles {w.candles}
          </span>
        )
      }
    >
      <p className="mb-2 text-sm text-muted">
        {isFriday
          ? "Sunday comes fast after Shabbat. Here's what's waiting — get anything you need ready now."
          : "Get things ready before candle lighting."}
      </p>
      {isFriday && (
        <>
          {events.length > 0 && (
            <ul className="mb-2 space-y-1">
              {events.map((e) => (
                <li key={e.key} className="flex gap-2 text-sm">
                  <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-muted">{e.start ?? "all day"}</span>
                  <span dir="auto" className="truncate text-ink">
                    {e.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="label mt-2">Sunday&apos;s tasks</p>
          {sundayTasks.length === 0 && <p className="text-sm text-faint">Nothing on Sunday yet.</p>}
          <ul>
            {sundayTasks.map((x) => (
              <TaskRow key={x.id} task={x} project={t.project(x.project_id)} onChange={(p) => t.saveTask({ id: x.id, ...p })} onDelete={() => t.removeTask(x.id)} />
            ))}
          </ul>
          <AddTask placeholder="Add something for Sunday" onAdd={(title) => t.saveTask(newTask({ title, date: sunday }))} />
        </>
      )}
      {!isFriday && <AddTask placeholder="Add a prep task for today" onAdd={(title) => t.saveTask(newTask({ title, date: today }))} />}
    </Card>
  );
}
