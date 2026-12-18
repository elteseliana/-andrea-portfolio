import { describe, expect, it } from "vitest";
import { currentWindow, windowsFrom } from "./shabbat";

describe("shabbat windows", () => {
  const items = [
    { category: "candles", date: "2026-12-18T16:18:00+02:00", title: "Candle lighting: 16:18" },
    { category: "parashat", date: "2026-12-19", title: "Parashat Vayigash" },
    { category: "havdalah", date: "2026-12-19T17:19:00+02:00", title: "Havdalah: 17:19" },
    // Pesach I then chol hamoed then Shabbat (Israel)
    { category: "candles", date: "2027-04-21T18:53:00+03:00", title: "c" },
    { category: "holiday", date: "2027-04-22", title: "Pesach I", yomtov: true },
    { category: "havdalah", date: "2027-04-22T19:53:00+03:00", title: "h" },
  ];
  const ws = windowsFrom(items);

  it("pairs candle lighting with havdalah", () => {
    expect(ws).toHaveLength(2);
    expect(ws[0]).toMatchObject({ date: "2026-12-18", candles: "16:18", havdalah: "17:19", title: "Shabbat", parasha: "Parashat Vayigash" });
    expect(ws[1]).toMatchObject({ title: "Pesach I", candles: "18:53" });
  });

  it("knows when it's Shabbat", () => {
    expect(currentWindow(ws, new Date("2026-12-18T15:00:00Z"))?.title).toBe("Shabbat"); // 17:00 Friday
    expect(currentWindow(ws, new Date("2026-12-18T13:00:00Z"))).toBeNull(); // 15:00 Friday
    expect(currentWindow(ws, new Date("2026-12-19T15:30:00Z"))).toBeNull(); // 17:30 Saturday, after havdalah
  });
});
