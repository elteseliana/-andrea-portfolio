import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Plan" };

export default function Page() {
  return (
    <ComingSoon
      tone="green"
      title="Plan"
      phase={2}
      subtitle="Day, week and month — calendar and tasks together."
      bullets={["Google Calendar two-way sync (main + family calendar)", "Day / Week / Month views", "Drag tasks from the Inbox onto days and times", "Colour by School, Training, Business, People & chesed, Rest"]}
    />
  );
}
