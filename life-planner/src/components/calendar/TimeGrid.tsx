"use client";
import { useDroppable } from "@dnd-kit/core";
import clsx from "clsx";
import { Flame } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatDay, nowTime, todayISO } from "@/lib/dates";
import { layoutLanes, onDate, toMin, type PlanItem } from "@/lib/planItems";
import type { QuietWindow } from "@/lib/shabbat";
import { Draggable, ItemChip, TimedBlock, taskDrag } from "./Blocks";

export const GRID = { startHour: 6, endHour: 24, hourPx: 52 };

export type GridGeometry = { startHour: number; hourPx: number };

/** Hours down the side, one column per day. Drop a task anywhere to give it that time. */
export function TimeGrid({
  dates,
  items,
  shabbat,
  onOpen,
  onSlot,
  onPickDay,
}: {
  dates: string[];
  items: PlanItem[];
  shabbat: QuietWindow[];
  onOpen: (item: PlanItem) => void;
  onSlot: (date: string, time: string | null) => void;
  onPickDay?: (date: string) => void;
}) {
  const earliest = Math.min(
    GRID.startHour,
    ...dates.flatMap((d) => onDate(items, d).filter((i) => i.start).map((i) => Math.floor(toMin(i.start!) / 60))),
  );
  const startHour = Math.max(0, earliest);
  const hours = Array.from({ length: GRID.endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * GRID.hourPx;
  const scroller = useRef<HTMLDivElement>(null);
  const multi = dates.length > 1;

  // Open near "now" (or 7am) instead of at the top.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const h = dates.includes(todayISO()) ? Math.max(startHour, Number(nowTime().slice(0, 2)) - 1) : Math.max(startHour, 7);
    el.scrollTop = (h - startHour) * GRID.hourPx;
  }, [dates, startHour]);

  const allDay = dates.map((d) => onDate(items, d).filter((i) => i.allDay));
  const hasAllDay = allDay.some((l) => l.length);

  return (
    <div className="card overflow-hidden">
      {multi && (
        <div className="flex border-b border-line bg-card/70 pl-11">
          {dates.map((d) => {
            const today = d === todayISO();
            return (
              <button key={d} onClick={() => onPickDay?.(d)} className="flex-1 py-2 text-center hover:bg-mist/60">
                <span className="block text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted">{formatDay(d, { weekday: "short", day: undefined, month: undefined })}</span>
                <span
                  className={clsx(
                    "mx-auto mt-0.5 grid size-8 place-items-center rounded-full text-[0.95rem] font-semibold",
                    today ? "bg-green-deep text-[#fffcf5]" : "text-ink",
                  )}
                >
                  {Number(d.slice(8))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* all-day strip: drop here to keep a task on the day without a time */}
      <div className={clsx("flex border-b border-line", !hasAllDay && "min-h-9")}>
        <div className="w-11 shrink-0 py-1.5 pr-1 text-right text-[0.6rem] uppercase leading-tight tracking-wider text-faint">all day</div>
        {dates.map((d, i) => (
          <AllDayCell key={d} date={d} items={allDay[i]} onOpen={onOpen} />
        ))}
      </div>

      <div ref={scroller} className="max-h-[68dvh] overflow-y-auto overscroll-contain md:max-h-[70dvh]">
        <div className="relative flex" style={{ height }}>
          <div className="w-11 shrink-0">
            {hours.map((h) => (
              <div key={h} className="relative text-right" style={{ height: GRID.hourPx }}>
                <span className="absolute -top-2 right-1.5 text-[0.66rem] tabular-nums text-faint">{h === startHour ? "" : `${String(h).padStart(2, "0")}:00`}</span>
              </div>
            ))}
          </div>
          {dates.map((d) => (
            <DayColumn
              key={d}
              date={d}
              items={onDate(items, d).filter((i) => i.start)}
              startHour={startHour}
              hours={hours.length}
              shabbat={shabbat}
              onOpen={onOpen}
              onSlot={onSlot}
              compact={dates.length > 3}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function AllDayCell({ date, items, onOpen }: { date: string; items: PlanItem[]; onOpen: (i: PlanItem) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `allday:${date}`, data: { type: "day", date } });
  return (
    <div ref={setNodeRef} className={clsx("min-w-0 flex-1 space-y-0.5 border-l border-line p-1", isOver && "bg-green-soft")}>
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
  );
}

function DayColumn({
  date,
  items,
  startHour,
  hours,
  shabbat,
  onOpen,
  onSlot,
  compact,
}: {
  date: string;
  items: PlanItem[];
  startHour: number;
  hours: number;
  shabbat: QuietWindow[];
  onOpen: (i: PlanItem) => void;
  onSlot: (date: string, time: string | null) => void;
  compact: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${date}`, data: { type: "timed", date, startHour } });
  const top = (min: number) => ((min - startHour * 60) / 60) * GRID.hourPx;
  const isToday = date === todayISO();
  const nowMin = toMin(nowTime());

  // Shabbat / Yom Tov shading
  const quiet = shabbat
    .filter((w) => w.date <= date && date <= w.end.slice(0, 10))
    .map((w) => {
      const from = w.date === date ? toMin(w.candles) : 0;
      const to = w.end.slice(0, 10) === date ? toMin(w.havdalah) : 1440;
      return { w, from, to };
    });

  return (
    <div
      ref={setNodeRef}
      data-col={date}
      className={clsx("relative min-w-0 flex-1 border-l border-line", isOver && "bg-green-soft/50")}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const y = e.nativeEvent.offsetY;
        const min = Math.floor((startHour * 60 + (y / GRID.hourPx) * 60) / 30) * 30;
        onSlot(date, `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);
      }}
    >
      {Array.from({ length: hours }, (_, i) => (
        <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-line/70" style={{ top: i * GRID.hourPx }} />
      ))}
      {Array.from({ length: hours }, (_, i) => (
        <div key={`h${i}`} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line/40" style={{ top: i * GRID.hourPx + GRID.hourPx / 2 }} />
      ))}

      {quiet.map(({ w, from, to }) => (
        <div
          key={w.start}
          className="pointer-events-none absolute inset-x-0 bg-gold-soft/70"
          style={{ top: Math.max(0, top(from)), height: Math.max(0, top(to) - Math.max(0, top(from))) }}
        >
          {w.date === date && (
            <span className="absolute left-1 top-0.5 inline-flex items-center gap-0.5 text-[0.62rem] font-semibold text-gold-deep">
              <Flame size={10} /> {compact ? w.candles : `${w.title} · ${w.candles}`}
            </span>
          )}
        </div>
      ))}

      {layoutLanes(items).map(({ item, s, e, lane, lanes }) => {
        const style = {
          top: top(s) + 1,
          height: Math.max(20, ((e - s) / 60) * GRID.hourPx - 2),
          left: `calc(${(lane / lanes) * 100}% + 2px)`,
          width: `calc(${100 / lanes}% - 4px)`,
        };
        const small = (e - s) < 45 || compact;
        return item.kind === "task" ? (
          <Draggable key={item.key} id={`task:${item.task!.id}`} data={taskDrag(item)} className="absolute z-10" style={style}>
            <TimedBlock item={item} compact={small} onOpen={() => onOpen(item)} />
          </Draggable>
        ) : (
          <div key={item.key} className="absolute z-[5]" style={style}>
            <TimedBlock item={item} compact={small} onOpen={() => onOpen(item)} />
          </div>
        );
      })}

      {isToday && nowMin >= startHour * 60 && (
        <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: top(nowMin) }}>
          <span className="-ml-1 size-2 rounded-full bg-rose-deep" />
          <span className="h-[2px] flex-1 bg-rose-deep/80" />
        </div>
      )}
    </div>
  );
}
