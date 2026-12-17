import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Your Year" };

export default function Page() {
  return (
    <ComingSoon
      tone="lavender"
      title="Your Year"
      phase={5}
      subtitle="The big picture."
      bullets={["Vision board", "Life wheel", "12-month milestones", "Year habit heatmap"]}
    />
  );
}
