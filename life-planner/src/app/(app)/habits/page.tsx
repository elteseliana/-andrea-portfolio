import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Habits" };

export default function Page() {
  return (
    <ComingSoon
      tone="lavender"
      title="Habits"
      phase={5}
      subtitle="A missed day is just a gap."
      bullets={["Days × habits grid", "Streaks and monthly mini charts", "Optional photo per habit"]}
    />
  );
}
