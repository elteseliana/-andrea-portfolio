import { NextResponse } from "next/server";

/** Live USD→ILS rate from Frankfurter (European Central Bank data, free, no key). */
export async function GET() {
  try {
    const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=ILS", {
      next: { revalidate: 60 * 60 * 6 },
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { date: string; rates: { ILS: number } };
    return NextResponse.json({ rate: json.rates.ILS, date: json.date });
  } catch {
    return NextResponse.json({ error: "Rate service unavailable" }, { status: 502 });
  }
}
