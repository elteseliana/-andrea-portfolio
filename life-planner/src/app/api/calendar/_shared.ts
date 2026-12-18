import "server-only";
import { NextResponse } from "next/server";
import { NotConnected } from "@/lib/google/server";
import { GoogleError } from "@/lib/google/sync";

/** Turn errors into calm JSON. Never echoes event contents or tokens into logs. */
export function fail(e: unknown) {
  if (e instanceof NotConnected) return NextResponse.json({ connected: false, reason: e.message }, { status: 200 });
  if (e instanceof GoogleError) {
    console.error(`calendar: Google error ${e.status}`);
    return NextResponse.json({ error: e.message, status: e.status }, { status: 502 });
  }
  console.error("calendar: unexpected error", e instanceof Error ? e.name : "unknown");
  return NextResponse.json({ error: "Something went wrong talking to Google Calendar" }, { status: 500 });
}

export const unauthorized = () => NextResponse.json({ error: "Not signed in" }, { status: 401 });
