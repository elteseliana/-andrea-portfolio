import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Weekly Reset" };

export default function Page() {
  return (
    <ComingSoon
      tone="green"
      title="Weekly Reset"
      phase={2}
      subtitle="Sunday: look back, then set up the week."
      bullets={["Last week's tasks and habits", "What worked / what didn't", "Carry over: Let go or Pick a day", "Empty-your-head box"]}
    />
  );
}
