import type { Metadata } from "next";
import { WeeklyResetView } from "./WeeklyResetView";

export const metadata: Metadata = { title: "Weekly Reset" };

export default function Page() {
  return <WeeklyResetView />;
}
