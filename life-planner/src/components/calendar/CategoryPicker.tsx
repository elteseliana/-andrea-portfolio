"use client";
import clsx from "clsx";
import { CATEGORIES } from "@/lib/categories";
import type { Category } from "@/lib/types";

/** Five colour chips: School, Training, Business, People & chesed, Rest & sleep. */
export function CategoryPicker({
  value,
  onChange,
  allowNone = true,
}: {
  value: Category | null;
  onChange: (c: Category | null) => void;
  allowNone?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Colour">
      {CATEGORIES.map((c) => {
        const on = value === c.id;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on && allowNone ? null : c.id)}
            className={clsx(
              "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition",
              on ? "shadow-sm" : "border-line bg-card text-muted",
            )}
            style={on ? { background: c.fill, borderColor: c.edge, color: c.text } : undefined}
          >
            <span className="size-2.5 rounded-full" style={{ background: c.edge }} />
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
