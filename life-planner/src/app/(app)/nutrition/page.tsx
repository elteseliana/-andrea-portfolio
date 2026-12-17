import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Nutrition" };

export default function Page() {
  return (
    <ComingSoon
      tone="blush"
      title="Nutrition"
      phase={3}
      subtitle="Your nutritionist's plan, day by day."
      bullets={["Daily checklist in time order", "Seed protocol by cycle day + cold sore protocol", "Water tracker (2 L)", "Meal plan, pack list, “Also ate”, grocery list", "Copy for my nutritionist"]}
    />
  );
}
