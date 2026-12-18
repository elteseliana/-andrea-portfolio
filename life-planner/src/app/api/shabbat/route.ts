import { NextResponse, type NextRequest } from "next/server";
import { windowsFrom } from "@/lib/shabbat";

const RAANANA = "293807"; // GeoNames id Hebcal uses for Ra'anana
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Candle lighting & havdalah for Ra'anana (Israel holiday schedule). Only the city is sent to Hebcal. */
export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  if (!ISO.test(from) || !ISO.test(to)) return NextResponse.json({ error: "from/to must be YYYY-MM-DD" }, { status: 400 });
  const q = new URLSearchParams({
    v: "1", cfg: "json", geonameid: RAANANA, c: "on", M: "on", maj: "on", s: "on", i: "on", start: from, end: to,
  });
  try {
    const res = await fetch(`https://www.hebcal.com/hebcal?${q}`, { next: { revalidate: 60 * 60 * 24 } });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { items?: Parameters<typeof windowsFrom>[0] };
    return NextResponse.json({ windows: windowsFrom(json.items ?? []) });
  } catch {
    return NextResponse.json({ error: "Shabbat times unavailable" }, { status: 502 });
  }
}
