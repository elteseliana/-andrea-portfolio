"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, CalendarX2, Car, Footprints, Inbox, ListTodo, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DayAgenda } from "@/components/calendar/DayAgenda";
import { EventSheet } from "@/components/calendar/EventSheet";
import { TaskSheet } from "@/components/calendar/TaskSheet";
import { PrepForSunday, ShabbatBanner } from "@/components/ShabbatCards";
import { Countdown } from "@/components/Countdown";
import { FlowerVase } from "@/components/Illustrations";
import { AddTask, TaskRow } from "@/components/TaskRow";
import { toast } from "@/components/Toast";
import { Card, EmptyState, IconBubble, Progress } from "@/components/ui";
import { celebrateFrom } from "@/lib/celebrate";
import { useCalendarEvents, useEventCategories, useShabbat } from "@/lib/calendar";
import { addDays, formatDay, greeting, todayISO } from "@/lib/dates";
import { buildItems, onDate } from "@/lib/planItems";
import { useRows, useSettings } from "@/lib/db";
import { newTask, useTasks } from "@/lib/tasks";
import type { CalEvent, Task } from "@/lib/types";

/** Little progress ring for the header card. */
function Ring({ value }: { value: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <svg width="50" height="50" viewBox="0 0 50 50" className="-rotate-90">
      <circle cx="25" cy="25" r={r} stroke="#e5dac6" strokeWidth="5" fill="none" />
      <motion.circle
        cx="25"
        cy="25"
        r={r}
        stroke="#2f4f3c"
        strokeWidth="5"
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

function Stat({ children, label, href }: { children: React.ReactNode; label: string; href?: string }) {
  const body = (
    <div className="flex h-full flex-col justify-center rounded-2xl border border-line bg-paper/70 px-3 py-2">
      <span className="flex items-center gap-1 text-xl font-semibold text-ink">{children}</span>
      <span className="text-[0.7rem] uppercase tracking-[0.12em] text-muted">{label}</span>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function Hero({ done, total, top3, inbox }: { done: number; total: number; top3: number; inbox: number }) {
  const today = todayISO();
  return (
    <section className="card frame relative overflow-hidden">
      {/* striped awning with a scalloped edge */}
      <div className="awning h-7 md:h-9" aria-hidden />
      <div className="scallops" aria-hidden />

      <FlowerVase className="pointer-events-none absolute -bottom-2 right-1 w-[7.5rem] md:right-6 md:w-[10.5rem]" />

      <div className="relative px-5 pb-5 pt-2 md:px-7 md:pb-7">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-gold-deep">
          {formatDay(today, { weekday: "long", month: "long" })}
        </p>
        <h1 className="mt-1 pr-24 text-ink md:pr-0">
          <span className="title-serif block text-[1.9rem] leading-tight md:text-[2.4rem]">{greeting()},</span>
          <span className="font-script block text-[3.1rem] leading-[0.9] text-green-deep md:text-[4rem]">Eliana</span>
        </h1>

        <div className="mt-5 grid max-w-md grid-cols-3 gap-2 pr-20 md:pr-0">
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-paper/70 p-1.5 pr-2">
            <div className="relative shrink-0">
              <Ring value={total ? done / total : 0} />
              <span className="absolute inset-0 grid place-items-center text-[0.72rem] font-bold text-ink">
                {done}/{total}
              </span>
            </div>
            <span className="hidden text-[0.7rem] uppercase tracking-[0.12em] text-muted sm:block">done</span>
          </div>
          <Stat label="top 3">
            {top3}
            <Star size={14} className="fill-gold text-gold-deep" />
          </Stat>
          <Stat label="inbox" href="/inbox">
            {inbox}
            <Inbox size={14} className="text-rose-deep" />
          </Stat>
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
  const cal = useCalendarEvents(today, addDays(today, 2));
  const cats = useEventCategories();
  const shabbat = useShabbat();
  const items = buildItems(cal.events, tasks, (e) => cats.categoryOf(e));
  const dayItems = onDate(items, today).filter((i) => i.kind === "event" || i.start || i.task?.on_calendar);
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [event, setEvent] = useState<CalEvent | null>(null);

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
      <ShabbatBanner windows={shabbat} />
      <Hero done={doneCount} total={todays.length} top3={top3.length} inbox={inbox} />

      {/* countdowns */}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {settings.race_date && (
          <Countdown tone="rose" label={settings.race_name} date={settings.race_date} icon={<Footprints size={20} />} href="/settings" />
        )}
        {settings.driving_test_date && (
          <Countdown tone="blue" label="Driving test" date={settings.driving_test_date} icon={<Car size={20} />} href="/settings" />
        )}
        {!settings.race_date && !settings.driving_test_date && (
          <Link href="/settings" className="card tone-rose flex flex-1 items-center gap-3 p-3.5 text-sm text-muted hover:text-ink">
            <IconBubble tone="rose">
              <Footprints size={18} />
            </IconBubble>
            <span>
              Add your half-marathon date in <span className="font-semibold text-rose-deep">Settings</span> to start the countdown.
            </span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4">
          <Card tone="gold" icon={<Star size={15} />} title="Top 3">
            {top3.length ? (
              <ul>
                <AnimatePresence initial={false}>{top3.map((t) => row(t))}</AnimatePresence>
              </ul>
            ) : (
              <p className="py-1 text-sm text-muted">Tap the ☆ on any task to make it one of today&apos;s three.</p>
            )}
          </Card>

          <Card
            tone="green"
            icon={<ListTodo size={15} />}
            title="Tasks"
            action={
              todays.length > 0 && (
                <span className="rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-green-deep tabular-nums">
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
              <div className="mt-4 border-t border-line pt-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-rose-deep">From earlier</p>
                <ul>
                  <AnimatePresence initial={false}>{overdue.map((t) => row(t, true))}</AnimatePresence>
                </ul>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card
            tone="blue"
            icon={<CalendarDays size={15} />}
            title="Your day"
            action={
              <Link href="/plan?view=day" className="rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-blue-deep">
                Plan
              </Link>
            }
          >
            {!cal.connected ? (
              <div className="flex items-start gap-2.5 py-1 text-sm text-muted">
                <CalendarX2 size={17} className="mt-0.5 shrink-0 text-blue-deep" />
                <p>Google Calendar isn&apos;t connected yet — sign out and back in with Google (Settings) to see your day here.</p>
              </div>
            ) : dayItems.length === 0 ? (
              <EmptyState
                tone="blue"
                icon={<CalendarDays size={22} />}
                title={cal.loading ? "Loading…" : "A clear day"}
                line={cal.loading ? "Fetching your calendar." : "Nothing in your calendar today. Tap Plan to block out some time."}
              />
            ) : (
              <DayAgenda
                date={today}
                items={dayItems}
                onOpen={(i) => (i.kind === "task" ? setEditing(i.task!) : setEvent(i.event!))}
                onToggle={(i, el) => {
                  const done = !i.task!.done;
                  change(i.task!, { done, done_at: done ? new Date().toISOString() : null });
                  if (done) onDone(i.task!, el);
                }}
              />
            )}
            {cal.error && <p className="mt-2 text-xs text-rose-deep">Couldn&apos;t refresh from Google just now.</p>}
          </Card>
          <PrepForSunday windows={shabbat} sundayItems={onDate(items, addDays(today, 2))} />
        </div>
      </div>
      <TaskSheet task={editing} onClose={() => setEditing(null)} />
      <EventSheet event={event} onClose={() => setEvent(null)} />
    </div>
  );
}
