"use client";
import { useEffect } from "react";
import { useCalendarSync, useGoogleCalendars } from "@/lib/calendar";
import { useSettings } from "@/lib/db";
import type { CalendarPrefs } from "@/lib/types";

/** Invisible: keeps Google Calendar in sync, and finds the family "Eliana" calendar the first time. */
export function CalendarSync() {
  useCalendarSync();
  const { settings, update, loading } = useSettings();
  const prefs = settings.calendars as CalendarPrefs;
  const needsFamily = !loading && prefs.family === undefined;
  const list = useGoogleCalendars(needsFamily);

  useEffect(() => {
    if (!needsFamily || !list.data?.connected) return;
    const fam = list.data.calendars.find((c) => !c.primary && c.name.trim().toLowerCase() === "eliana");
    // null = "looked, none found" so we don't ask again.
    update({ calendars: { ...prefs, main: "primary", family: fam?.id ?? null } });
  }, [needsFamily, list.data, prefs, update]);

  return null;
}
