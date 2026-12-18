"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { guessCategory } from "./categories";
import { addDays, todayISO } from "./dates";
import { useRows, useSave } from "./db";
import type { QuietWindow } from "./shabbat";
import type { CalEvent, Category, EventCategory } from "./types";

export type EventsResponse = { connected: boolean; events: CalEvent[]; reason?: string };
export type SyncStatus = { at: string | null; ok: boolean; connected: boolean; message?: string; running?: boolean };

const SYNC_KEY = ["gcal-sync"];

/** Google Calendar events for a date range (read only). Cached on the device for offline use. */
export function useCalendarEvents(from: string, to: string) {
  const q = useQuery({
    queryKey: ["gcal", from, to],
    queryFn: async (): Promise<EventsResponse> => {
      const res = await fetch(`/api/calendar/events?from=${from}&to=${to}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't load your calendar");
      return { connected: json.connected !== false, events: json.events ?? [], reason: json.reason };
    },
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  return {
    events: q.data?.events ?? [],
    connected: q.data?.connected ?? true,
    reason: q.data?.reason,
    loading: q.isLoading,
    error: q.error ? (q.error as Error).message : null,
  };
}

/** Your colour choices for events, plus a smart guess for the rest. */
export function useEventCategories() {
  const rows = useRows<EventCategory>("event_categories").data ?? [];
  const { save } = useSave<EventCategory>("event_categories");
  const map = new Map(rows.map((r) => [r.key, r]));
  return {
    categoryOf: (ev: Pick<CalEvent, "seriesKey" | "title">): Category | null =>
      map.get(ev.seriesKey)?.category ?? guessCategory(ev.title),
    isChosen: (ev: Pick<CalEvent, "seriesKey">) => map.has(ev.seriesKey),
    /** Stored in the planner only — Google Calendar is never changed. */
    setCategory: (ev: Pick<CalEvent, "seriesKey">, category: Category) => {
      const row = map.get(ev.seriesKey);
      save(row ? { id: row.id, category } : { key: ev.seriesKey, category });
    },
  };
}

export function useSyncStatus() {
  return useQuery<SyncStatus>({
    queryKey: SYNC_KEY,
    queryFn: () => ({ at: null, ok: true, connected: true }),
    initialData: { at: null, ok: true, connected: true },
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  }).data;
}

/** Runs the two-way sync now. */
export async function runSync(qc: ReturnType<typeof useQueryClient>) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  const prev = qc.getQueryData<SyncStatus>(SYNC_KEY);
  if (prev?.running) return;
  qc.setQueryData<SyncStatus>(SYNC_KEY, { ...(prev ?? { at: null, ok: true, connected: true }), running: true });
  try {
    const res = await fetch("/api/calendar/sync", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (json.connected === false) {
      qc.setQueryData<SyncStatus>(SYNC_KEY, { at: prev?.at ?? null, ok: false, connected: false, message: json.reason });
      return;
    }
    if (!res.ok) throw new Error(json.error ?? "Sync failed");
    qc.setQueryData<SyncStatus>(SYNC_KEY, { at: json.at, ok: true, connected: true });
    const changed = json.created + json.updated + json.pulled + json.removedTasks + json.deletedInGoogle + json.skipped;
    if (changed > 0) {
      qc.invalidateQueries({ queryKey: ["rows", "tasks"] });
      qc.invalidateQueries({ queryKey: ["gcal"] });
    }
  } catch (e) {
    qc.setQueryData<SyncStatus>(SYNC_KEY, {
      at: prev?.at ?? null,
      ok: false,
      connected: true,
      message: (e as Error).message,
    });
  }
}

/** Keeps the planner and Google Calendar in step: on open, on return, every few minutes, and after each change. */
export function useCalendarSync() {
  const qc = useQueryClient();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const soon = (ms = 1500) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => runSync(qc), ms);
    };
    soon(300);
    const every = setInterval(() => soon(0), 3 * 60_000);
    const onFocus = () => document.visibilityState === "visible" && soon(200);
    window.addEventListener("online", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    // After a task change reaches the server, push it to Google.
    const unsub = qc.getMutationCache().subscribe((e) => {
      const key = e.mutation?.options.mutationKey;
      if (e.type === "updated" && e.mutation?.state.status === "success" && key?.[0] === "db" && (key[1] === "tasks" || key[1] === "gcal_outbox")) {
        soon();
      }
    });
    return () => {
      clearTimeout(timer.current);
      clearInterval(every);
      window.removeEventListener("online", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      unsub();
    };
  }, [qc]);
}

/** Shabbat / Yom Tov times for Ra'anana, a few weeks either side of today. */
export function useShabbat() {
  const from = addDays(todayISO(), -7);
  const to = addDays(todayISO(), 60);
  const q = useQuery({
    queryKey: ["shabbat", from],
    queryFn: async () => {
      const res = await fetch(`/api/shabbat?from=${from}&to=${to}`);
      if (!res.ok) throw new Error("Shabbat times unavailable");
      return ((await res.json()) as { windows: QuietWindow[] }).windows;
    },
    staleTime: 12 * 60 * 60_000,
    gcTime: 7 * 24 * 60 * 60_000,
  });
  return q.data ?? [];
}

export type GoogleCalendarInfo = { id: string; name: string; primary: boolean; canWrite: boolean; color: string | null };

export function useGoogleCalendars(enabled = true) {
  return useQuery({
    queryKey: ["gcal-list"],
    enabled,
    queryFn: async (): Promise<{ connected: boolean; calendars: GoogleCalendarInfo[]; reason?: string }> => {
      const res = await fetch("/api/calendar/calendars");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't load your calendars");
      return { connected: json.connected !== false, calendars: json.calendars ?? [], reason: json.reason };
    },
    staleTime: 10 * 60_000,
  });
}
