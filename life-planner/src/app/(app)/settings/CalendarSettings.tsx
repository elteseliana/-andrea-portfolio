"use client";
import { useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { CalendarDays, Check, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { runSync, useGoogleCalendars, useSyncStatus } from "@/lib/calendar";
import { useSettings } from "@/lib/db";
import type { CalendarPrefs } from "@/lib/types";

export function CalendarSettings({ email }: { email: string | null }) {
  const qc = useQueryClient();
  const { settings, update } = useSettings();
  const prefs = settings.calendars as CalendarPrefs;
  const list = useGoogleCalendars();
  const sync = useSyncStatus();
  const others = (list.data?.calendars ?? []).filter((c) => !c.primary);
  const extra = prefs.extra ?? [];
  const connected = list.data?.connected !== false && sync?.connected !== false;

  const setPrefs = (p: Partial<CalendarPrefs>) => {
    update({ calendars: { ...prefs, main: "primary", ...p } });
    qc.invalidateQueries({ queryKey: ["gcal"] });
  };

  return (
    <Card tone="blue" icon={<CalendarDays size={15} />} title="Google Calendar">
      <div className="flex items-start gap-3">
        <div className={clsx("grid size-10 shrink-0 place-items-center rounded-full shadow-sm", connected ? "bg-card text-blue-deep" : "bg-rose-soft text-rose-deep")}>
          {connected ? <Check size={20} /> : <CalendarDays size={20} />}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium text-ink">{email ?? "Signed in with Google"}</p>
          <p className="mt-0.5 text-muted">
            {!connected
              ? "Not connected — sign out below and sign in again with Google, and tick the calendar permission."
              : sync?.at
                ? `Synced ${new Date(sync.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                : "Connected"}
            {sync && !sync.ok && sync.connected && sync.message ? ` · last try failed: ${sync.message}` : ""}
          </p>
        </div>
        <Button size="sm" variant="soft" onClick={() => runSync(qc)} aria-label="Sync now">
          <RefreshCw size={14} className={clsx(sync?.running && "animate-spin")} /> Sync
        </Button>
      </div>

      <div className="mt-4 space-y-3 border-t border-line pt-3">
        <div>
          <p className="label">Main calendar · read &amp; write</p>
          <p className="text-sm text-ink">Your own Google calendar ({email ?? "primary"}). Timed planner tasks are added here.</p>
        </div>

        <div>
          <p className="label">Family calendar · read only</p>
          {list.isLoading ? (
            <p className="text-sm text-muted">Loading your calendars…</p>
          ) : (
            <select
              className="field"
              value={prefs.family ?? ""}
              onChange={(e) => setPrefs({ family: e.target.value || null, extra: extra.filter((x) => x !== e.target.value) })}
              disabled={!others.length}
            >
              <option value="">{others.length ? "None" : "No other calendars found"}</option>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {others.filter((c) => c.id !== prefs.family).length > 0 && (
          <div>
            <p className="label">Also show (read only)</p>
            <div className="flex flex-wrap gap-1.5">
              {others
                .filter((c) => c.id !== prefs.family)
                .map((c) => {
                  const on = extra.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setPrefs({ extra: on ? extra.filter((x) => x !== c.id) : [...extra, c.id] })}
                      className={clsx(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold",
                        on ? "border-blue-deep bg-blue-soft text-blue-deep" : "border-line bg-card text-muted",
                      )}
                    >
                      <span className="size-2 rounded-full" style={{ background: c.color ?? "#8b9fd3" }} />
                      {c.name}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        <div className="flex gap-2.5 rounded-2xl bg-card/80 p-3 text-xs text-muted">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-green-deep" />
          <p>
            The planner only ever changes or deletes events <b>it created</b> for your tasks. Your routine, school and family events are read only —{" "}
            <Lock size={11} className="inline" /> it never touches them. Colours you pick for them stay in the planner.
          </p>
        </div>
      </div>
    </Card>
  );
}
