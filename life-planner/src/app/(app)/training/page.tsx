import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Training" };

export default function Page() {
  return (
    <ComingSoon
      tone="blush"
      title="Training"
      phase={5}
      subtitle="Runs, strength and the road to 21k."
      bullets={["Your own workout templates on days", "Run log with auto pace", "Half-marathon countdown, weekly distance", "Personal bests"]}
    />
  );
}
