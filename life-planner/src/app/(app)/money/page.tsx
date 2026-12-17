import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Money" };

export default function Page() {
  return (
    <ComingSoon
      tone="butter"
      title="Money"
      phase={4}
      subtitle="Earned, spent, saved — and what you have now."
      bullets={["Earnings by source (Bread Club & Tutoring flow in)", "This year's total and current balance", "Savings goals, spending log, monthly summary"]}
    />
  );
}
