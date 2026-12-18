"use client";
import clsx from "clsx";
import { Lock, Repeat } from "lucide-react";
import { haptic } from "@/lib/celebrate";
import { nowTime, todayISO } from "@/lib/dates";
import type { PlanItem } from "@/lib/planItems";
import { CheckButton } from "@/components/ui";
import { colorsFor } from "./Blocks";

/** A day as a simple timeline list: all-day first, then by time, with a "now" marker. */
export function DayAgenda({
  date,
  items,
  onOpen,
  onToggle,
}: {
  date: string;
  items: PlanItem[];
  onOpen: (i: PlanItem) => void;
  onToggle: (i: PlanItem, el: HTMLElement) => void;
}) {
  const allDay = items.filter((i) => i.allDay);
  const timed = items.filter((i) => !i.allDay);
  const now = nowTime();
  const nowIndex = date === todayISO() ? timed.findIndex((i) => (i.end ?? i.start!) > now) : -1;

  return (
    <ul className="space-y-1.5">
      {allDay.map((it) => (
        <Row key={it.key} item={it} onOpen={onOpen} onToggle={onToggle} />
      ))}
      {timed.map((it, i) => (
        <li key={it.key}>
          {i === nowIndex && <NowLine time={now} />}
          <Row item={it} onOpen={onOpen} onToggle={onToggle} asDiv />
        </li>
      ))}
      {nowIndex === -1 && date === todayISO() && timed.length > 0 && <NowLine time={now} />}
    </ul>
  );
}

function NowLine({ time }: { time: string }) {
  return (
    <div className="my-1 flex items-center gap-2" aria-label={`Now, ${time}`}>
      <span className="w-12 text-right text-[0.7rem] font-bold tabular-nums text-rose-deep">{time}</span>
      <span className="size-2 rounded-full bg-rose-deep" />
      <span className="h-px flex-1 bg-rose-deep/60" />
    </div>
  );
}

function Row({
  item,
  onOpen,
  onToggle,
  asDiv,
}: {
  item: PlanItem;
  onOpen: (i: PlanItem) => void;
  onToggle: (i: PlanItem, el: HTMLElement) => void;
  asDiv?: boolean;
}) {
  const c = colorsFor(item);
  const body = (
    <div className="flex min-h-12 items-center gap-2.5">
      <span className="w-12 shrink-0 text-right text-[0.74rem] font-semibold tabular-nums leading-tight text-muted">
        {item.start ?? "all day"}
        {item.end && <span className="block font-normal text-faint">{item.end}</span>}
      </span>
      <button
        onClick={() => onOpen(item)}
        className={clsx(
          "flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border-l-[3px] px-2.5 py-1.5 text-left",
          item.family && "border border-dashed border-l-[3px]",
        )}
        style={{ background: c.fill, borderColor: c.edge, color: c.text }}
      >
        <span dir="auto" className={clsx("min-w-0 flex-1 truncate text-sm font-semibold", item.done && "line-through opacity-60")}>
          {item.title}
        </span>
        {item.event?.recurring && <Repeat size={12} className="shrink-0 opacity-70" />}
        {item.family && <Lock size={12} className="shrink-0 opacity-70" />}
      </button>
      {item.kind === "task" ? (
        <CheckButton
          checked={item.done}
          label={`Mark "${item.title}" done`}
          onToggle={(el) => {
            haptic();
            onToggle(item, el);
          }}
        />
      ) : (
        <span className="w-[26px] shrink-0" />
      )}
    </div>
  );
  return asDiv ? body : <li>{body}</li>;
}
