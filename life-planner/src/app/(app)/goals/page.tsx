import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Goals" };

export default function Page() {
  return (
    <ComingSoon
      tone="lavender"
      title="Goals"
      phase={5}
      subtitle="Where you're headed in 2027."
      bullets={["Make $100,000 (reads from Money)", "Run a half marathon (21k)", "Get abs", "Photos, steps, next step, recent wins"]}
    />
  );
}
