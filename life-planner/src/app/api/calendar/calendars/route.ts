import { NextResponse } from "next/server";
import { currentUser, googleFor } from "@/lib/google/server";
import { fail, unauthorized } from "../_shared";

export const dynamic = "force-dynamic";

/** Your Google calendars, so Settings can pick the family one. */
export async function GET() {
  const me = await currentUser();
  if (!me) return unauthorized();
  try {
    const items = await googleFor(me.user.id).listCalendars();
    return NextResponse.json({
      connected: true,
      calendars: items.map((c) => ({ id: c.id, name: c.summary, primary: !!c.primary, canWrite: c.accessRole === "owner" || c.accessRole === "writer", color: c.backgroundColor ?? null })),
    });
  } catch (e) {
    return fail(e);
  }
}
