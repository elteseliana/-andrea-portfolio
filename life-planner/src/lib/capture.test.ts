import { describe, expect, it } from "vitest";
import { parseCapture } from "./capture";

// Thursday 17 Dec 2026, 10:00 in Israel (08:00 UTC)
const NOW = new Date("2026-12-17T08:00:00Z");

describe("parseCapture", () => {
  it("pulls a weekday and time out", () => {
    expect(parseCapture("dentist Tue 4pm", NOW)).toEqual({
      title: "dentist",
      date: "2026-12-22",
      time: "16:00",
    });
  });

  it("leaves notes without dates alone", () => {
    expect(parseCapture("email Rachel about the site", NOW)).toEqual({
      title: "email Rachel about the site",
      date: null,
      time: null,
    });
  });

  it("understands tomorrow without a time", () => {
    expect(parseCapture("buy flour tomorrow", NOW)).toEqual({
      title: "buy flour",
      date: "2026-12-18",
      time: null,
    });
  });

  it("keeps Hebrew text intact", () => {
    const r = parseCapture("שיעור פיזיקה Sunday at 17:30", NOW);
    expect(r.title).toBe("שיעור פיזיקה");
    expect(r.date).toBe("2026-12-20");
    expect(r.time).toBe("17:30");
  });

  it("handles a plain date", () => {
    expect(parseCapture("math test 5 Jan", NOW).date).toBe("2027-01-05");
  });
});
