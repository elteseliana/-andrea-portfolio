"use client";
import { useDroppable } from "@dnd-kit/core";
import clsx from "clsx";
import { Flame, Plus } from "lucide-react";
import { addDays, formatDay, todayISO } from "@/lib/dates";
import { onDate, type PlanItem } from "@/lib/planItems";
import type { QuietWindow } from "@/lib/shabbat";
import { Draggable, ItemChip, colorsFor, taskDrag } from "./Blocks";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Month at a glance. Tap a day to open it; drop a task on a day to move it. */
export function MonthGrid({
  month,
  dates,
  items,
  shabbat,
  onPickDay,
}: {
  month: string; // YYYY-MM
  dates: string[];
  items: PlanItem[];
  shabbat: QuietWindow[];
  onPickDay: (d: string) => void;
}) {
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line bg-card/70">
        {WEEKDAYS.map((w) => (
          <p key={w} className="py-2 text-center text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted">
            {w}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {dates.map((d) => (
          <MonthCell
            key={d}
            date={d}
            inMonth={d.startsWith(month)}
            items={onDate(items, d)}
            candles={shabbat.find((w) => w.date === d)?.candles}
            onPick={() => onPickDay(d)}
          />
        ))}
      </div>
    </div>
  );
}

function MonthCell({ date, inMonth, items, candles, onPick }: { date: string; inMonth: boolean; items: PlanItem[]; candles?: string; onPick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}`, data: { type: "day", date } });
  const today = date === todayISO();
  const shown = items.slice(0, 3);
  return (
    <div
      ref={setNodeRef}
      onClick={(e) => e.target === e.currentTarget && onPick()}
      className={clsx(
        "relative min-h-[4.25rem] min-w-0 cursor-pointer border-b border-r border-line p-1 md:min-h-[6.5rem] md:p-1.5",
        !inMonth && "bg-mist/50",
        isOver && "bg-green-soft",
      )}
    >
      <button onClick={onPick} className="flex w-full items-center justify-between gap-1">
        <span
          className={clsx(
            "grid size-6 place-items-center rounded-full text-[0.78rem] font-semibold md:size-7",
            today ? "bg-green-deep text-[#fffcf5]" : inMonth ? "text-ink" : "text-faint",
          )}
        >
          {Number(date.slice(8))}
        </span>
        {candles && (
          <span className="hidden items-center gap-0.5 text-[0.6rem] font-semibold text-gold-deep md:inline-flex">
            <Flame size={10} />
            {candles}
          </span>
        )}
      </button>
      {/* phone: colour dots */}
      <div className="mt-1 flex flex-wrap gap-[3px] md:hidden" onClick={onPick}>
        {items.slice(0, 6).map((it) => (
          <span key={it.key} className={clsx("size-[7px] rounded-full", it.done && "opacity-40")} style={{ background: colorsFor(it).edge }} />
        ))}
      </div>
      {/* laptop: chips */}
      <div className="mt-1 hidden space-y-0.5 md:block">
        {shown.map((it) =>
          it.kind === "task" ? (
            <Draggable key={it.key} id={`task:${it.task!.id}`} data={taskDrag(it)}>
              <ItemChip item={it} onOpen={onPick} />
            </Draggable>
          ) : (
            <ItemChip key={it.key} item={it} onOpen={onPick} />
          ),
        )}
        {items.length > shown.length && <p className="px-1 text-[0.66rem] font-semibold text-muted">+{items.length - shown.length} more</p>}
      </div>
    </div>
  );
}

/** Phone week: seven day cards, easy to thumb through. */
export function WeekAgenda({
  dates,
  items,
  shabbat,
  onOpen,
  onAdd,
  onPickDay,
}: {
  dates: string[];
  items: PlanItem[];
  shabbat: QuietWindow[];
  onOpen: (i: PlanItem) => void;
  onAdd: (date: string) => void;
  onPickDay: (d: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      {dates.map((d) => (
        <AgendaDay
          key={d}
          date={d}
          items={onDate(items, d)}
          window={shabbat.find((w) => w.date === d)}
          onOpen={onOpen}
          onAdd={() => onAdd(d)}
          onPick={() => onPickDay(d)}
        />
      ))}
    </div>
  );
}

function AgendaDay({
  date,
  items,
  window: w,
  onOpen,
  onAdd,
  onPick,
}: {
  date: string;
  items: PlanItem[];
  window?: QuietWindow;
  onOpen: (i: PlanItem) => void;
  onAdd: () => void;
  onPick: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}`, data: { type: "day", date } });
  const today = date === todayISO();
  return (
    <section ref={setNodeRef} className={clsx("card p-3", today && "ring-2 ring-green-deep/25", isOver && "bg-green-soft")}>
      <div className="mb-1.5 flex items-center gap-2">
        <button onClick={onPick} className="flex items-baseline gap-2 text-left">
          <span className={clsx("title-serif text-[1.35rem] leading-none", today ? "text-green-deep" : "text-ink")}>
            {formatDay(date, { weekday: "long", day: undefined, month: undefined })}
          </span>
          <span className="text-xs font-semibold text-muted">{formatDay(date, { weekday: undefined })}</span>
        </button>
        {w && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[0.66rem] font-semibold text-gold-deep">
            <Flame size={11} /> {w.candles}
          </span>
        )}
        <button onClick={onAdd} aria-label={`Add to ${formatDay(date)}`} className="ml-auto grid size-9 place-items-center rounded-full bg-mist text-muted">
          <Plus size={16} />
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-faint">Free</p>
      ) : (
        <div className="space-y-1">
          {items.map((it) =>
            it.kind === "task" ? (
              <Draggable key={it.key} id={`task:${it.task!.id}`} data={taskDrag(it)}>
                <ItemChip item={it} onOpen={() => onOpen(it)} />
              </Draggable>
            ) : (
              <ItemChip key={it.key} item={it} onOpen={() => onOpen(it)} />
            ),
          )}
        </div>
      )}
    </section>
  );
}

export const monthDates = (month: string) => {
  const first = `${month}-01`;
  const start = addDays(first, -new Date(`${first}T12:00:00Z`).getUTCDay());
  const out: string[] = [];
  for (let d = start; out.length < 42; d = addDays(d, 1)) out.push(d);
  // trim a trailing week that's entirely next month
  return out.slice(35).every((d) => !d.startsWith(month)) ? out.slice(0, 35) : out;
};
