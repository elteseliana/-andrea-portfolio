"use client";
import { useIsMutating } from "@tanstack/react-query";
import { CloudOff } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Shows a small "Offline — N changes waiting" pill when there's no connection. */
export function OnlineBadge() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const waiting = useIsMutating();
  if (online) return null;
  return (
    <span className="mt-2 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blush-soft px-3 py-1.5 text-xs font-semibold text-blush-deep">
      <CloudOff size={14} /> Offline{waiting ? ` · ${waiting} waiting` : ""}
    </span>
  );
}
