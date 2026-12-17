"use client";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";
import { useEffect, useState, type ReactNode } from "react";
import { makeQueryClient } from "@/lib/db";
import { ToastHost } from "./Toast";

const CACHE_KEY = "life-planner-cache";

const persister = createAsyncStoragePersister({
  storage: {
    getItem: (k) => get(k),
    setItem: (k, v) => set(k, v),
    removeItem: (k) => del(k),
  },
  key: CACHE_KEY,
  throttleTime: 800,
});

/** Wipe everything cached on this device (used on sign-out). */
export async function clearDeviceCache() {
  await del(CACHE_KEY);
  if ("caches" in window) {
    for (const k of await caches.keys()) await caches.delete(k);
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(makeQueryClient);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);

  return (
    <PersistQueryClientProvider
      client={qc}
      persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 * 7, buster: "v1" }}
      onSuccess={() => qc.resumePausedMutations().then(() => qc.invalidateQueries())}
    >
      {children}
      <ToastHost />
    </PersistQueryClientProvider>
  );
}
