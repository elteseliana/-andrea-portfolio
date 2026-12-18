import "server-only";
import { adminSupabase, isAllowedEmail, serverSupabase } from "../supabase/server";
import type { GEvent } from "./events";
import { APP_KEY } from "./events";
import { GoogleError, type GoogleCalendar } from "./sync";

// Overridable only so the app can be tested against a fake Google locally.
const API = process.env.GOOGLE_API_ORIGIN ?? "https://www.googleapis.com";
const OAUTH = process.env.GOOGLE_OAUTH_ORIGIN ?? "https://oauth2.googleapis.com";

export class NotConnected extends Error {}

/** The signed-in owner, checked on the server. */
export async function currentUser() {
  const supabase = await serverSupabase();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || !isAllowedEmail(user.email)) return null;
  return { user, supabase };
}

const tokens = new Map<string, { token: string; exp: number }>();

/** A short-lived Google access token, made from the refresh token saved at sign-in. */
async function accessToken(userId: string): Promise<string> {
  const hit = tokens.get(userId);
  if (hit && hit.exp > Date.now() + 60_000) return hit.token;

  const { data, error } = await adminSupabase().from("google_tokens").select("refresh_token").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (!data?.refresh_token) throw new NotConnected("No Google connection yet");

  const res = await fetch(`${OAUTH}/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      refresh_token: data.refresh_token,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !json.access_token) {
    if (json.error === "invalid_grant") throw new NotConnected("Google access expired — sign out and in again");
    throw new GoogleError(res.status, `Google sign-in refresh failed (${json.error ?? res.status})`);
  }
  tokens.set(userId, { token: json.access_token, exp: Date.now() + (json.expires_in ?? 3600) * 1000 });
  return json.access_token;
}

const enc = encodeURIComponent;

/** Google Calendar REST calls for one user. */
export function googleFor(userId: string) {
  async function call<T>(path: string, init: RequestInit & { etag?: string } = {}): Promise<T> {
    const token = await accessToken(userId);
    const headers: Record<string, string> = { authorization: `Bearer ${token}` };
    if (init.body) headers["content-type"] = "application/json";
    if (init.etag) headers["if-match"] = init.etag;
    const res = await fetch(`${API}/calendar/v3${path}`, { ...init, headers, cache: "no-store" });
    if (res.status === 204) return undefined as T;
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new GoogleError(res.status, j.error?.message ?? `Google Calendar error ${res.status}`);
    }
    return (await res.json()) as T;
  }

  async function list(calendarId: string, params: Record<string, string>): Promise<GEvent[]> {
    const out: GEvent[] = [];
    let page: string | undefined;
    do {
      const q = new URLSearchParams({ maxResults: "2500", ...params, ...(page ? { pageToken: page } : {}) });
      const r = await call<{ items?: GEvent[]; nextPageToken?: string }>(`/calendars/${enc(calendarId)}/events?${q}`);
      out.push(...(r.items ?? []));
      page = r.nextPageToken;
    } while (page && out.length < 10_000);
    return out;
  }

  const cal: GoogleCalendar & {
    listCalendars(): Promise<{ id: string; summary: string; primary?: boolean; accessRole: string; backgroundColor?: string }[]>;
    listRange(calendarId: string, from: string, to: string): Promise<GEvent[]>;
  } = {
    listAppEvents: (calendarId) => list(calendarId, { privateExtendedProperty: `${APP_KEY}=1`, showDeleted: "true" }),
    async getEvent(calendarId, eventId) {
      try {
        return await call<GEvent>(`/calendars/${enc(calendarId)}/events/${enc(eventId)}`);
      } catch (e) {
        if (e instanceof GoogleError && (e.status === 404 || e.status === 410)) return null;
        throw e;
      }
    },
    insert: (calendarId, body) =>
      call<GEvent>(`/calendars/${enc(calendarId)}/events`, { method: "POST", body: JSON.stringify(body) }),
    patch: (calendarId, eventId, body, etag) =>
      call<GEvent>(`/calendars/${enc(calendarId)}/events/${enc(eventId)}`, { method: "PATCH", body: JSON.stringify(body), etag }),
    remove: (calendarId, eventId, etag) =>
      call<void>(`/calendars/${enc(calendarId)}/events/${enc(eventId)}`, { method: "DELETE", etag }),
    async listCalendars() {
      const r = await call<{ items?: { id: string; summary: string; summaryOverride?: string; primary?: boolean; accessRole: string; backgroundColor?: string }[] }>(
        `/users/me/calendarList?maxResults=250`,
      );
      return (r.items ?? []).map((c) => ({ ...c, summary: c.summaryOverride ?? c.summary }));
    },
    listRange: (calendarId, from, to) =>
      list(calendarId, {
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: `${from}T00:00:00+03:00`,
        timeMax: `${to}T23:59:59+02:00`,
        timeZone: "Asia/Jerusalem",
      }),
  };
  return cal;
}
