import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanView } from "./PlanView";

export const metadata: Metadata = { title: "Plan" };

export default function Page() {
  return (
    <Suspense>
      <PlanView />
    </Suspense>
  );
}
