import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Tutoring" };

export default function Page() {
  return (
    <ComingSoon
      tone="butter"
      title="Tutoring"
      phase={4}
      subtitle="Students, sessions and who still owes you."
      bullets={["Students list", "Sessions at 60₪/hour", "Monthly totals → Money"]}
    />
  );
}
