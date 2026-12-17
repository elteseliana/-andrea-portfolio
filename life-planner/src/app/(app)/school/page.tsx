import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "School" };

export default function Page() {
  return (
    <ComingSoon
      tone="butter"
      title="School"
      phase={4}
      subtitle="Tests, bagruts and tutors."
      bullets={["Test countdowns, soonest first", "Next tutor session from your calendar", "“What to go over” notes per tutor"]}
    />
  );
}
