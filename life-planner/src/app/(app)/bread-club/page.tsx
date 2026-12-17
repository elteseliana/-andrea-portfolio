import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "The Bread Club" };

export default function Page() {
  return (
    <ComingSoon
      tone="butter"
      title="The Bread Club"
      phase={4}
      subtitle="Orders, bake lists and the 50/50 split."
      bullets={["Orders with flavours, delivery and payment", "Next order deadline countdown", "My bake list per delivery day", "Weekly money and workshops"]}
    />
  );
}
