"use client";
import { useSyncExternalStore } from "react";

/** True on laptop-sized screens (Tailwind's md breakpoint). */
export function useIsWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 768px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false,
  );
}
