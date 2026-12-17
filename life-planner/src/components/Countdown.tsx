"use client";
import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { daysUntil, formatDay } from "@/lib/dates";
import { IconBubble, TONE, type Tone } from "./ui";

export function Countdown({
  label,
  date,
  icon,
  href,
  tone = "blush",
}: {
  label: string;
  date: string;
  icon: ReactNode;
  href?: string;
  tone?: Tone;
}) {
  const d = daysUntil(date);
  const body = (
    <div className={clsx("card flex min-w-[10rem] flex-1 items-center gap-3 p-3.5", TONE[tone].card)}>
      <IconBubble tone={tone} size="lg">
        {icon}
      </IconBubble>
      <div className="min-w-0">
        <p className="title-serif text-[1.9rem] font-bold leading-none text-ink tabular-nums">
          {d > 0 ? d : d === 0 ? "Today!" : "Done"}
          {d > 0 && <span className="ml-1 font-sans text-xs font-medium text-muted">{d === 1 ? "day" : "days"}</span>}
        </p>
        <p dir="auto" className="mt-1 truncate text-xs text-muted">
          {label} · {formatDay(date, { weekday: undefined })}
        </p>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="flex flex-1">
      {body}
    </Link>
  ) : (
    body
  );
}
