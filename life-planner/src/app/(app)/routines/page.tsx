import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Routines" };

export default function Page() {
  return (
    <ComingSoon
      tone="lavender"
      title="Routines"
      phase={5}
      subtitle="Checklists that reset themselves."
      bullets={["Morning, evening, weekly, monthly", "Auto-reset at the right time"]}
    />
  );
}
