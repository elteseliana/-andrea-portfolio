"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, CalendarRange, CheckCheck, History, Leaf, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/Toast";
import { Button, Card, PageHeader, Progress } from "@/components/ui";
import { useCalendarEvents } from "@/lib/calendar";
import { parseCapture } from "@/lib/capture";
import { celebrateFrom } from "@/lib/celebrate";
import { addDays, formatDay, friendlyDay, isoDate, todayISO, weekday } from "@/lib/dates";
import { useRows, useSave } from "@/lib/db";
import { useTasks } from "@/lib/tasks";
import type { InboxItem, Task, WeeklyReview } from "@/lib/types";

export function WeeklyResetView() {
  const today = todayISO();
  const week = addDays(today, -weekday(today)); // this Sunday
  const lastWeek = addDays(week, -7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));

  const t = useTasks();
  const reviews = useRows<WeeklyReview>("weekly_reviews", { eq: { week_start: week }, order: [] });
  const { save: saveReview } = useSave<WeeklyReview>("weekly_reviews");
  const review = reviews.data?.[0];
  const cal = useCalendarEvents(week, addDays(week, 6));

  // Look back: last Sunday → Saturday
  const inLast = (d: string | null) => !!d && d >= lastWeek && d < week;
  const planned = t.tasks.filter((x) => inLast(x.date));
  const doneLast = t.tasks.filter((x) => x.done && (inLast(x.date) || inLast(x.done_at ? isoDate(new Date(x.done_at)) : null)));
  const carry = t.tasks.filter((x) => !x.done && x.date && x.date < week);

  function saveField(patch: Partial<WeeklyReview>) {
    if (review) saveReview({ id: review.id, ...patch });
    else saveReview({ week_start: week, completed: false, ...patch });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Weekly Reset"
        subtitle={`${weekday(today) === 0 ? "Happy Sunday. " : ""}Week of ${formatDay(week, { weekday: undefined, month: "long" })} — look back, clear the decks, set up the week.`}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Look back */}
        <Card tone="gold" icon={<History size={15} />} title="1 · Look back">
          <div className="mb-3 flex items-end justify-between">
            <p className="text-sm text-muted">
              {formatDay(lastWeek, { weekday: undefined })} – {formatDay(addDays(week, -1), { weekday: undefined })}
            </p>
            <p className="title-serif text-[2rem] leading-none text-gold-deep">
              {doneLast.length}
              <span className="ml-1 text-base text-muted">done</span>
            </p>
          </div>
          {planned.length > 0 && <Progress tone="gold" value={planned.filter((x) => x.done).length / planned.length} className="mb-3" />}
          {doneLast.length > 0 ? (
            <ul className="mb-3 max-h-40 space-y-1 overflow-y-auto pr-1 text-sm">
              {doneLast.map((x) => (
                <li key={x.id} className="flex items-center gap-2 text-ink">
                  <CheckCheck size={14} className="shrink-0 text-green-deep" />
                  <span dir="auto" className="truncate">
                    {x.title}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-sm text-muted">No ticked-off tasks last week — that&apos;s okay. This is a fresh one.</p>
          )}
          <Reflection
            key={`wins-${review?.id ?? "new"}`}
            label="What went well?"
            placeholder="Wins, big or small…"
            value={review?.wins ?? ""}
            onSave={(wins) => saveField({ wins })}
          />
          <Reflection
            key={`hard-${review?.id ?? "new"}`}
            label="What was hard — and what would help?"
            placeholder="Be kind to yourself…"
            value={review?.hard ?? ""}
            onSave={(hard) => saveField({ hard })}
          />
        </Card>

        {/* 2. Carry over */}
        <Card
          tone="rose"
          icon={<Leaf size={15} />}
          title="2 · Carry over"
          action={
            carry.length > 1 && (
              <button
                className="rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold text-rose-deep"
                onClick={() => {
                  const before = [...carry];
                  t.removeTask(before.map((x) => x.id));
                  toast(`Let go of ${before.length}`, { label: "Undo", run: () => before.forEach((b) => t.restoreTask(b)) });
                }}
              >
                Let go of all
              </button>
            )
          }
        >
          {carry.length === 0 ? (
            <p className="py-2 text-sm text-muted">Nothing left over. Clean slate!</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted">Unfinished from before this week. Give each one a day, or let it go.</p>
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {carry.map((x) => (
                    <CarryRow key={x.id} task={x} days={days} t={t} />
                  ))}
                </AnimatePresence>
              </ul>
            </>
          )}
        </Card>

        {/* 3. Empty your head */}
        <BrainDump />

        {/* 4. This week */}
        <Card tone="blue" icon={<CalendarRange size={15} />} title="4 · This week">
          <div className="mb-3 grid grid-cols-7 gap-1">
            {days.map((d) => {
              const n = cal.events.filter((e) => e.date <= d && d <= e.endDate && !e.taskId).length + t.tasks.filter((x) => x.date === d).length;
              return (
                <div key={d} className={clsx("rounded-xl border border-line bg-card/80 px-0.5 py-1.5 text-center", d === today && "ring-2 ring-green-deep/30")}>
                  <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted">{formatDay(d, { weekday: "narrow", day: undefined, month: undefined })}</p>
                  <p className="text-sm font-semibold text-ink">{Number(d.slice(8))}</p>
                  <div className="mx-auto mt-1 flex h-8 w-2.5 items-end overflow-hidden rounded-full bg-mist">
                    <span className="w-full rounded-full bg-blue-deep/70" style={{ height: `${Math.min(100, n * 14)}%` }} />
                  </div>
                  <p className="mt-0.5 text-[0.62rem] tabular-nums text-muted">{n}</p>
                </div>
              );
            })}
          </div>
          <Reflection
            key={`focus-${review?.id ?? "new"}`}
            label="One thing that would make this week great"
            placeholder="My focus this week is…"
            value={review?.focus ?? ""}
            onSave={(focus) => saveField({ focus })}
          />
          <a href={`/plan?view=week&d=${week}`} className="mt-1 inline-block text-sm font-semibold text-blue-deep underline">
            Open the week in Plan →
          </a>
        </Card>
      </div>

      <FinishCard done={!!review?.completed} onFinish={(el) => {
        saveField({ completed: true });
        celebrateFrom(el);
        toast("Week reset — you're set up. Have a great one!");
      }} />
    </div>
  );
}

function Reflection({ label, placeholder, value, onSave }: { label: string; placeholder: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <label className="mt-3 block">
      <span className="label">{label}</span>
      <textarea
        dir="auto"
        rows={2}
        className="field min-h-20 resize-y"
        placeholder={placeholder}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== value && onSave(v)}
      />
    </label>
  );
}

function CarryRow({ task, days, t }: { task: Task; days: string[]; t: ReturnType<typeof useTasks> }) {
  const [pick, setPick] = useState(false);
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -24 }} className="rounded-2xl border border-line bg-card p-2.5">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p dir="auto" className="truncate text-sm font-medium text-ink">
            {task.title}
          </p>
          <p className="text-[0.7rem] text-muted">was {friendlyDay(task.date!)}</p>
        </div>
        <button
          onClick={() => {
            t.removeTask(task.id);
            toast("Let go", { label: "Undo", run: () => t.restoreTask(task) });
          }}
          className="min-h-9 rounded-full bg-rose-soft px-3 text-xs font-semibold text-rose-deep"
        >
          Let go
        </button>
        <button onClick={() => setPick((p) => !p)} className={clsx("min-h-9 rounded-full px-3 text-xs font-semibold", pick ? "bg-green-deep text-[#fffcf5]" : "bg-green-soft text-green-deep")}>
          Pick a day
        </button>
      </div>
      {pick && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {days
            .filter((d) => d >= todayISO())
            .map((d) => (
              <button
                key={d}
                onClick={() => {
                  t.saveTask({ id: task.id, date: d });
                  toast(`Moved to ${friendlyDay(d)}`);
                }}
                className="min-h-9 rounded-full border border-line bg-paper px-3 text-xs font-semibold text-ink"
              >
                {d === todayISO() ? "Today" : formatDay(d, { day: undefined, month: undefined })}
              </button>
            ))}
        </div>
      )}
    </motion.li>
  );
}

/** Type everything on your mind, one per line — each becomes an Inbox item. */
function BrainDump() {
  const [text, setText] = useState("");
  const { save } = useSave<InboxItem>("inbox_items");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <Card tone="plum" icon={<Brain size={15} />} title="3 · Empty your head">
      <p className="mb-2 text-sm text-muted">Everything swirling around — one thing per line. It all goes to your Inbox to sort later.</p>
      <textarea
        dir="auto"
        rows={6}
        className="field min-h-36 resize-y"
        placeholder={"email Rachel about the site\nbuy spelt flour\nmaths test Thursday"}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Button
        className="mt-3 w-full"
        disabled={!lines.length}
        onClick={() => {
          save(
            lines.map((l) => {
              const p = parseCapture(l);
              return { text: l, parsed_title: p.title, parsed_date: p.date, parsed_time: p.time, created_at: new Date().toISOString() };
            }),
          );
          toast(`${lines.length} ${lines.length === 1 ? "thing" : "things"} sent to your Inbox`);
          setText("");
        }}
      >
        <Send size={16} /> Send {lines.length || ""} to Inbox
      </Button>
    </Card>
  );
}

function FinishCard({ done, onFinish }: { done: boolean; onFinish: (el: HTMLElement) => void }) {
  return (
    <section className="card frame flex flex-col items-center gap-2 p-6 text-center">
      <Sparkles className="text-gold-deep" size={22} />
      <p className="font-script text-[2.4rem] leading-none text-green-deep">{done ? "All set" : "Ready?"}</p>
      <p className="max-w-sm text-sm text-muted">{done ? "This week's reset is done. See you next Sunday." : "When you've been through each step, mark the week as reset."}</p>
      {!done && (
        <Button className="mt-2" onClick={(e) => onFinish(e.currentTarget)}>
          <CheckCheck size={16} /> Finish my reset
        </Button>
      )}
    </section>
  );
}

