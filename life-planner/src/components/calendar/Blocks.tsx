"use client";
import { useDraggable } from "@dnd-kit/core";
import clsx from "clsx";
import { Check, Lock, Repeat } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { NO_CATEGORY, categoryMeta } from "@/lib/categories";
import type { PlanItem } from "@/lib/planItems";

export const colorsFor = (item: Pick<PlanItem, "category">) => categoryMeta(item.category) ?? NO_CATEGORY;

export type DragData =
  | { kind: "task"; id: string; title: string; duration: number; hasTime: boolean }
  | { kind: "inbox"; id: string; title: string; duration: number; hasTime: false };

/** Makes a planner task draggable (Google-only events never are). */
export function Draggable({ id, data, children, className, style }: { id: string; data: DragData; children: ReactNode; className?: string; style?: CSSProperties }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="button"
      className={clsx(className, "touch-manipulation", isDragging && "opacity-30")}
      style={style}
    >
      {children}
    </div>
  );
}

export function taskDrag(item: PlanItem): DragData {
  return { kind: "task", id: item.task!.id, title: item.title, duration: item.task!.duration_min || 30, hasTime: !!item.start };
}

/** A timed block inside the day/week grid. */
export function TimedBlock({ item, compact, onOpen }: { item: PlanItem; compact?: boolean; onOpen: () => void }) {
  const c = colorsFor(item);
  return (
    <div
      onClick={onOpen}
      className={clsx(
        "h-full cursor-pointer overflow-hidden rounded-[10px] border-l-[3px] px-1.5 py-1 text-left leading-tight shadow-[0_1px_2px_rgb(80_60_30/0.08)] transition hover:brightness-[0.98]",
        item.family && "border border-dashed border-l-[3px]",
        item.done && "opacity-55",
      )}
      style={{ background: c.fill, borderColor: c.edge, color: c.text }}
    >
      <p dir="auto" className={clsx("truncate text-[0.74rem] font-semibold", item.done && "line-through")}>
        {item.done && <Check size={11} className="mr-0.5 inline" />}
        {item.title}
      </p>
      {!compact && (
        <p className="mt-0.5 flex items-center gap-1 truncate text-[0.66rem] opacity-80">
          {item.start}–{item.end}
          {item.event?.recurring && <Repeat size={10} />}
          {item.family && <Lock size={10} />}
        </p>
      )}
    </div>
  );
}

/** A one-line chip for all-day rows, month cells and lists. */
export function ItemChip({ item, onOpen, showTime = true }: { item: PlanItem; onOpen: () => void; showTime?: boolean }) {
  const c = colorsFor(item);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "flex w-full min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-[3px] text-left text-[0.72rem] font-semibold leading-tight",
        item.family && "border border-dashed",
        item.done && "opacity-55",
      )}
      style={{ background: c.fill, color: c.text, borderColor: c.edge }}
    >
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: c.edge }} />
      {showTime && item.start && <span className="shrink-0 tabular-nums opacity-80">{item.start}</span>}
      <span dir="auto" className={clsx("truncate", item.done && "line-through")}>
        {item.title}
      </span>
      {item.family && <Lock size={10} className="ml-auto shrink-0" />}
    </button>
  );
}
