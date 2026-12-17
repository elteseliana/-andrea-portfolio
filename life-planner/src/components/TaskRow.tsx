"use client";
import clsx from "clsx";
import { motion } from "framer-motion";
import { ArrowRight, CalendarClock, MoreHorizontal, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { addDays, friendlyDay, shortTime, todayISO } from "@/lib/dates";
import { haptic } from "@/lib/celebrate";
import type { Project, Task } from "@/lib/types";
import { CheckButton } from "./ui";

export function TaskRow({
  task,
  project,
  showDate,
  onChange,
  onDelete,
  onDone,
}: {
  task: Task;
  project?: Project;
  showDate?: boolean;
  onChange: (patch: Partial<Task>) => void;
  onDelete: () => void;
  onDone?: (el: HTMLElement) => void;
}) {
  const [menu, setMenu] = useState(false);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, transition: { duration: 0.18 } }}
      className="group"
    >
      <div className="flex min-h-12 items-center gap-3 py-1.5">
        <CheckButton
          checked={task.done}
          label={`Mark "${task.title}" done`}
          onToggle={(el) => {
            haptic();
            const done = !task.done;
            onChange({ done, done_at: done ? new Date().toISOString() : null });
            if (done) onDone?.(el);
          }}
        />
        <div className="min-w-0 flex-1">
          <p
            className={clsx(
              "truncate text-[0.95rem] transition-colors",
              task.done ? "text-faint line-through decoration-sage-deep/50" : "text-ink",
            )}
          >
            {/* dir=auto on an inline span: Hebrew reads right-to-left but the list stays aligned */}
            <span dir="auto">{task.title}</span>
          </p>
          {(task.start_time || project || (showDate && task.date)) && (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
              {showDate && task.date && <span>{friendlyDay(task.date)}</span>}
              {task.start_time && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock size={12} />
                  {shortTime(task.start_time)}
                </span>
              )}
              {project && (
                <span dir="auto" className="rounded-full bg-mist px-2">
                  {project.name}
                </span>
              )}
            </p>
          )}
        </div>
        <button
          aria-label={task.priority ? "Remove from top 3" : "Make a top-3 priority"}
          onClick={() => onChange({ priority: !task.priority })}
          className={clsx(
            "grid size-10 place-items-center rounded-full transition",
            task.priority ? "text-butter-deep" : "text-[#D9D3DF] hover:text-muted",
          )}
        >
          <Star size={18} fill={task.priority ? "#F6DF84" : "none"} strokeWidth={task.priority ? 2.2 : 1.8} />
        </button>
        <button
          aria-label="More"
          onClick={() => setMenu((m) => !m)}
          className="grid size-10 place-items-center rounded-full text-faint hover:bg-mist"
        >
          <MoreHorizontal size={18} />
        </button>
      </div>
      {menu && (
        <div className="mb-2 ml-9 flex flex-wrap gap-1.5">
          {task.date !== todayISO() && (
            <MenuBtn onClick={() => (onChange({ date: todayISO() }), setMenu(false))}>
              <ArrowRight size={14} /> Today
            </MenuBtn>
          )}
          <MenuBtn onClick={() => (onChange({ date: addDays(task.date ?? todayISO(), 1) }), setMenu(false))}>
            <ArrowRight size={14} /> {task.date ? "Next day" : "Tomorrow"}
          </MenuBtn>
          <MenuBtn onClick={() => (onChange({ date: null, start_time: null }), setMenu(false))}>Unschedule</MenuBtn>
          <MenuBtn danger onClick={onDelete}>
            <Trash2 size={14} /> Delete
          </MenuBtn>
        </div>
      )}
    </motion.li>
  );
}

function MenuBtn({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold",
        danger ? "bg-blush-soft text-blush-deep" : "bg-white text-ink shadow-sm",
      )}
    >
      {children}
    </button>
  );
}

/** Small inline "add a task" field. */
export function AddTask({ onAdd, placeholder = "Add a task" }: { onAdd: (title: string) => void; placeholder?: string }) {
  const [v, setV] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onAdd(v.trim());
        setV("");
      }}
      className="mt-1 flex items-center gap-3 py-1"
    >
      <span className="grid size-[26px] place-items-center rounded-full border-2 border-dashed border-[#D9D3DF] text-faint">+</span>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        dir="auto"
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-faint"
      />
    </form>
  );
}
