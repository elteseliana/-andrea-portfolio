import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Driving" };

export default function Page() {
  return (
    <ComingSoon
      tone="butter"
      title="Driving"
      phase={4}
      subtitle="19 lessons to the test."
      bullets={["Lesson tracker with notes", "Test date countdown", "Paid by me vs Dad"]}
    />
  );
}
