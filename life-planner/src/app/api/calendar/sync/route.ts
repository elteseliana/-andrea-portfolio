import { NextResponse } from "next/server";
import { currentUser, googleFor } from "@/lib/google/server";
import { syncCalendar, type OutboxRow, type SyncTask } from "@/lib/google/sync";
import { fail, unauthorized } from "../_shared";

export const dynamic = "force-dynamic";

/** Push planner changes to Google and pull Google edits back. Safe to call as often as you like. */
export async function POST() {
  const me = await currentUser();
  if (!me) return unauthorized();
  const { supabase, user } = me;
  try {
    const [tasks, outbox] = await Promise.all([
      // Only tasks that are, or should be, in Google.
      supabase.from("tasks").select("*").or("on_calendar.eq.true,gcal_event_id.not.is.null"),
      supabase.from("gcal_outbox").select("id, task_id, event_id"),
    ]);
    if (tasks.error) throw tasks.error;
    if (outbox.error) throw outbox.error;

    const result = await syncCalendar({
      google: googleFor(user.id),
      tasks: (tasks.data ?? []) as SyncTask[],
      outbox: (outbox.data ?? []) as OutboxRow[],
      store: {
        async updateTask(id, patch) {
          const { error } = await supabase.from("tasks").update(patch).eq("id", id);
          if (error) throw error;
        },
        async deleteTask(id) {
          const { error } = await supabase.from("tasks").delete().eq("id", id);
          if (error) throw error;
        },
        async deleteOutbox(id) {
          const { error } = await supabase.from("gcal_outbox").delete().eq("id", id);
          if (error) throw error;
        },
      },
    });
    return NextResponse.json({ connected: true, at: new Date().toISOString(), ...result });
  } catch (e) {
    return fail(e);
  }
}
