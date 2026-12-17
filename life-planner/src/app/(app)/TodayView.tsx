"use client";
import { AnimatePresence } from "framer-motion";
import { Car, CalendarDays, Footprints, ListTodo, Star } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { AddTask, TaskRow } from "@/components/TaskRow";
import { toast } from "@/components/Toast";
import { Card, EmptyState, PageHeader, Progress } from "@/components/ui";
import { celebrateFrom } from "@/lib/celebrate";
import { formatDay, greeting, todayISO } from "@/lib/dates";
import { useSettings } from "@/lib/db";
import { newTask, useTasks } from "@/lib/tasks";
import type { Task } from "@/lib/types";

export function TodayView() {
  const today = todayISO();
  const { settings } = useSettings();
  const { tasks, project, saveTask, removeTask, loading } = useTasks();

  const todays = tasks.filter((t) => t.date === today);
  const overdue = tasks.filter((t) => t.date && t.date < today && !t.done);
  const top3 = [...overdue, ...todays].filter((t) => t.priority && (!t.done || t.date === today)).slice(0, 3);
  const doneCount = todays.filter((t) => t.done).length;

  function change(task: Task, patch: Partial<Task>) {
    if (patch.priority && top3.length >= 3) {
      toast("Your top 3 is full — un-star one first");
      return;
    }
    saveTask({ id: task.id, ...patch });
  }

  function onDone(task: Task, el: HTMLElement) {
    const left = todays.filter((t) => !t.done && t.id !== task.id).length;
    if (task.date === today && left === 0 && todays.length > 1) {
      celebrateFrom(el);
      toast("Everything for today — done!");
    }
  }

  const row = (t: Task, showDate = false) => (
    <TaskRow
      key={t.id}
      task={t}
      project={project(t.project_id)}
      showDate={showDate}
      onChange={(p) => change(t, p)}
      onDelete={() => removeTask(t.id)}
      onDone={(el) => onDone(t, el)}
    />
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Today"
        subtitle={`${formatDay(today, { weekday: "long", month: "long" })} · ${greeting()}, Eliana`}
      />

      {/* countdowns */}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {settings.race_date && (
          <Countdown label={settings.race_name} date={settings.race_date} icon={<Footprints size={20} />} href="/settings" />
        )}
        {settings.driving_test_date && (
          <Countdown label="Driving test" date={settings.driving_test_date} icon={<Car size={20} />} href="/settings" />
        )}
        {!settings.race_date && !settings.driving_test_date && (
          <Link href="/settings" className="card flex-1 p-3.5 text-sm text-muted hover:text-navy">
            ⏳ Add your half-marathon date in <span className="font-semibold text-court">Settings</span> to start the countdown.
          </Link>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Card
            title={
              <span className="flex items-center gap-2">
                <Star size={16} className="text-court" /> Top 3
              </span>
            }
          >
            {top3.length ? (
              <ul>
                <AnimatePresence initial={false}>{top3.map((t) => row(t))}</AnimatePresence>
              </ul>
            ) : (
              <p className="py-2 text-sm text-muted">Tap the ☆ on any task to make it one of today&apos;s three.</p>
            )}
          </Card>

          <Card
            title={
              <span className="flex items-center gap-2">
                <ListTodo size={16} className="text-court" /> Tasks
              </span>
            }
            action={
              todays.length > 0 && (
                <span className="text-xs font-semibold text-muted tabular-nums">
                  {doneCount}/{todays.length}
                </span>
              )
            }
          >
            {todays.length > 0 && <Progress value={doneCount / todays.length} className="mb-2" />}
            {!loading && todays.length === 0 && overdue.length === 0 && (
              <p className="py-2 text-sm text-muted">Nothing on today yet — add one below, or sort your Inbox.</p>
            )}
            <ul>
              <AnimatePresence initial={false}>{todays.map((t) => row(t))}</AnimatePresence>
            </ul>
            <AddTask
              placeholder="Add a task for today"
              onAdd={(title) => saveTask(newTask({ title, date: today }))}
            />
            {overdue.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-clay">From earlier</p>
                <ul>
                  <AnimatePresence initial={false}>{overdue.map((t) => row(t, true))}</AnimatePresence>
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card
            title={
              <span className="flex items-center gap-2">
                <CalendarDays size={16} className="text-court" /> Calendar
              </span>
            }
          >
            <EmptyState
              title="Calendar is next"
              line="Your Google Calendar day shows up here once sync is switched on in Phase 2."
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
