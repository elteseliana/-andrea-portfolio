"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { daysUntil, formatDay } from "@/lib/dates";

export function Countdown({ label, date, icon, href }: { label: string; date: string; icon: ReactNode; href?: string }) {
  const d = daysUntil(date);
  const body = (
    <div className="card flex min-w-[9.5rem] flex-1 items-center gap-3 p-3.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-ball-soft text-court">{icon}</div>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-none text-navy tabular-nums">
          {d > 0 ? d : d === 0 ? "Today!" : "Done"}
          {d > 0 && <span className="ml-1 text-xs font-medium text-muted">{d === 1 ? "day" : "days"}</span>}
        </p>
        <p dir="auto" className="mt-1 truncate text-xs text-muted">
          {label} · {formatDay(date, { weekday: undefined })}
        </p>
      </div>
    </div>
  );
  return href ? <Link href={href} className="flex flex-1">{body}</Link> : body;
}
