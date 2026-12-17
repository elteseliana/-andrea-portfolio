import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Challenges" };

export default function Page() {
  return (
    <ComingSoon
      tone="lavender"
      title="Challenges"
      phase={5}
      subtitle="30-day, 75-day — one tick a day."
      bullets={["Daily tick with confetti", "Week strip and month calendar"]}
    />
  );
}
