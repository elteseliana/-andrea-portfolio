"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Car, Footprints, Inbox, ListTodo, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { AddTask, TaskRow } from "@/components/TaskRow";
import { toast } from "@/components/Toast";
import { Card, EmptyState, IconBubble, Progress } from "@/components/ui";
import { celebrateFrom } from "@/lib/celebrate";
import { formatDay, greeting, todayISO } from "@/lib/dates";
import { useRows, useSettings } from "@/lib/db";
import { newTask, useTasks } from "@/lib/tasks";
import type { Task } from "@/lib/types";

/** Little progress ring for the hero card. */
function Ring({ value }: { value: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
      <circle cx="28" cy="28" r={r} stroke="rgb(255 255 255 / 0.7)" strokeWidth="6" fill="none" />
      <motion.circle
        cx="28"
        cy="28"
        r={r}
        stroke="#8FB394"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

function Hero({ done, total, top3, inbox }: { done: number; total: number; top3: number; inbox: number }) {
  const today = todayISO();
  return (
    <section className="dreamy relative overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-card)] md:p-7">
      {/* soft floating shapes */}
      <motion.div
        aria-hidden
        className="absolute -right-10 -top-12 size-44 rounded-full bg-white/40 blur-sm"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-16 right-24 size-32 rounded-full bg-lavender/30 blur-md"
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <Sparkles aria-hidden size={18} className="absolute right-6 top-6 text-white" />

      <div className="relative">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink/60">
          {formatDay(today, { weekday: "long", month: "long" })}
        </p>
        <h1 className="title-serif mt-1 text-[2.4rem] leading-[1.05] text-ink md:text-[3rem]">
          {greeting()},<br className="md:hidden" /> Eliana
        </h1>

        <div className="mt-5 grid grid-cols-3 gap-2 md:max-w-lg">
          <div className="flex items-center gap-2 rounded-2xl bg-white/60 p-2 pr-3 backdrop-blur">
            <div className="relative">
              <Ring value={total ? done / total : 0} />
              <span className="absolute inset-0 grid place-items-center text-[0.75rem] font-bold text-ink">
                {done}/{total}
              </span>
            </div>
            <span className="hidden text-xs font-medium text-ink/70 sm:block">tasks done</span>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-white/60 px-3 py-2 backdrop-blur">
            <span className="flex items-center gap-1 text-xl font-bold text-ink">
              {top3}
              <Star size={15} className="fill-butter text-butter-deep" />
            </span>
            <span className="text-xs text-ink/70">top 3 set</span>
          </div>
          <Link href="/inbox" className="flex flex-col justify-center rounded-2xl bg-white/60 px-3 py-2 backdrop-blur">
            <span className="flex items-center gap-1 text-xl font-bold text-ink">
              {inbox}
              <Inbox size={15} className="text-blush-deep" />
            </span>
            <span className="text-xs text-ink/70">in inbox</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function TodayView() {
  const today = todayISO();
  const { settings } = useSettings();
  const { tasks, project, saveTask, removeTask, loading } = useTasks();
  const inbox = useRows<{ id: string }>("inbox_items").data?.length ?? 0;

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
      toast("Everything for today — done! ✨");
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
      <Hero done={doneCount} total={todays.length} top3={top3.length} inbox={inbox} />

      {/* countdowns */}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {settings.race_date && (
          <Countdown tone="blush" label={settings.race_name} date={settings.race_date} icon={<Footprints size={20} />} href="/settings" />
        )}
        {settings.driving_test_date && (
          <Countdown tone="sky" label="Driving test" date={settings.driving_test_date} icon={<Car size={20} />} href="/settings" />
        )}
        {!settings.race_date && !settings.driving_test_date && (
          <Link href="/settings" className="card tone-blush flex flex-1 items-center gap-3 p-3.5 text-sm text-muted hover:text-ink">
            <IconBubble tone="blush">
              <Footprints size={18} />
            </IconBubble>
            <span>
              Add your half-marathon date in <span className="font-semibold text-blush-deep">Settings</span> to start the countdown.
            </span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Card tone="butter" icon={<Star size={15} />} title="Top 3">
            {top3.length ? (
              <ul>
                <AnimatePresence initial={false}>{top3.map((t) => row(t))}</AnimatePresence>
              </ul>
            ) : (
              <p className="py-1 text-sm text-muted">Tap the ☆ on any task to make it one of today&apos;s three.</p>
            )}
          </Card>

          <Card
            tone="sage"
            icon={<ListTodo size={15} />}
            title="Tasks"
            action={
              todays.length > 0 && (
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-sage-deep tabular-nums">
                  {doneCount} of {todays.length}
                </span>
              )
            }
          >
            {todays.length > 0 && <Progress value={doneCount / todays.length} className="mb-2" />}
            {!loading && todays.length === 0 && overdue.length === 0 && (
              <p className="py-1 text-sm text-muted">Nothing on today yet — add one below, or sort your Inbox.</p>
            )}
            <ul>
              <AnimatePresence initial={false}>{todays.map((t) => row(t))}</AnimatePresence>
            </ul>
            <AddTask placeholder="Add a task for today" onAdd={(title) => saveTask(newTask({ title, date: today }))} />
            {overdue.length > 0 && (
              <div className="mt-4 border-t border-white pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-blush-deep">From earlier</p>
                <ul>
                  <AnimatePresence initial={false}>{overdue.map((t) => row(t, true))}</AnimatePresence>
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card tone="sky" icon={<CalendarDays size={15} />} title="Calendar">
            <EmptyState
              tone="sky"
              icon={<CalendarDays size={22} />}
              title="Calendar is next"
              line="Your Google Calendar day shows up here once sync is switched on in Phase 2."
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
