import { NextResponse, type NextRequest } from "next/server";
import { normalizeEvent } from "@/lib/google/events";
import { currentUser, googleFor } from "@/lib/google/server";
import { MAIN } from "@/lib/google/sync";
import type { CalEvent, CalendarPrefs } from "@/lib/types";
import { fail, unauthorized } from "../_shared";

export const dynamic = "force-dynamic";
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Read your calendars for a date range. Reading never changes anything in Google. */
export async function GET(req: NextRequest) {
  const me = await currentUser();
  if (!me) return unauthorized();
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  if (!ISO.test(from) || !ISO.test(to) || from > to) {
    return NextResponse.json({ error: "from/to must be YYYY-MM-DD" }, { status: 400 });
  }
  try {
    const { data: s } = await me.supabase.from("settings").select("calendars").maybeSingle();
    const prefs = (s?.calendars ?? {}) as CalendarPrefs;
    const google = googleFor(me.user.id);

    const sources: { id: string; source: CalEvent["source"] }[] = [{ id: MAIN, source: "main" }];
    if (prefs.family) sources.push({ id: prefs.family, source: "family" });
    for (const id of prefs.extra ?? []) if (id !== prefs.family && id !== MAIN) sources.push({ id, source: "extra" });

    const lists = await Promise.all(
      sources.map(async ({ id, source }) => {
        try {
          return (await google.listRange(id, from, to)).map((ev) => normalizeEvent(ev, id, source));
        } catch (e) {
          if (source === "main") throw e;
          return []; // a shared calendar you lost access to shouldn't break the page
        }
      }),
    );
    const events = lists.flat().filter((e): e is CalEvent => !!e && e.endDate >= from && e.date <= to);
    return NextResponse.json({ connected: true, events }, { headers: { "cache-control": "private, no-store" } });
  } catch (e) {
    return fail(e);
  }
}
