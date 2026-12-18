"use client";
import { Clock, ExternalLink, Lock, MapPin, Repeat } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { friendlyDay } from "@/lib/dates";
import { useEventCategories } from "@/lib/calendar";
import type { CalEvent } from "@/lib/types";
import { CategoryPicker } from "./CategoryPicker";

const SOURCE = { main: "Your calendar", family: "Family calendar", extra: "Shared calendar" };

/** Details for a Google event the planner didn't create. It can only be recoloured here — never changed in Google. */
export function EventSheet({ event, onClose }: { event: CalEvent | null; onClose: () => void }) {
  const cats = useEventCategories();
  return (
    <Sheet open={!!event} onClose={onClose} title={event ? <span dir="auto">{event.title}</span> : ""}>
      {event && (
        <div className="space-y-4">
          <ul className="space-y-2 text-sm text-ink">
            <li className="flex items-center gap-2">
              <Clock size={15} className="text-muted" />
              {friendlyDay(event.date)}
              {event.allDay ? " · all day" : ` · ${event.start}–${event.end}`}
            </li>
            {event.location && (
              <li className="flex items-center gap-2" dir="auto">
                <MapPin size={15} className="shrink-0 text-muted" />
                {event.location}
              </li>
            )}
            {event.recurring && (
              <li className="flex items-center gap-2">
                <Repeat size={15} className="text-muted" /> Part of a repeating routine
              </li>
            )}
            <li className="flex items-center gap-2 text-muted">
              <Lock size={15} /> {SOURCE[event.source]} · read only here
            </li>
          </ul>

          <div>
            <p className="label">Colour in your planner</p>
            <CategoryPicker value={cats.categoryOf(event)} allowNone={false} onChange={(c) => c && cats.setCategory(event, c)} />
            <p className="mt-1.5 text-xs text-muted">
              {event.recurring ? "Applies to every repeat. " : ""}Only changes how it looks here — Google Calendar stays exactly as it is.
            </p>
          </div>

          {event.link && (
            <a
              href={event.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-sm font-semibold text-blue-deep shadow-sm"
            >
              Open in Google Calendar <ExternalLink size={14} />
            </a>
          )}
        </div>
      )}
    </Sheet>
  );
}
