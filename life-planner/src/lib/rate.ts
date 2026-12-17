"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "./db";

const SIX_HOURS = 6 * 60 * 60 * 1000;

/** Keeps the USD→ILS rate fresh when "live" is on. Manual mode is never overwritten. */
export function useLiveRate() {
  const { settings, update, loading: settingsLoading } = useSettings();
  const [loading, setLoading] = useState(false);
  const tried = useRef(false);

  const refresh = useCallback(
    async (force = false) => {
      if (settings.rate_mode !== "live") return;
      const age = settings.rate_updated_at ? Date.now() - Date.parse(settings.rate_updated_at) : Infinity;
      if (!force && age < SIX_HOURS) return;
      setLoading(true);
      try {
        const res = await fetch("/api/rate");
        if (res.ok) {
          const { rate } = (await res.json()) as { rate: number };
          update({ usd_ils_rate: rate, rate_updated_at: new Date().toISOString() });
        }
      } finally {
        setLoading(false);
      }
    },
    [settings.rate_mode, settings.rate_updated_at, update],
  );

  useEffect(() => {
    if (settingsLoading || tried.current) return;
    tried.current = true;
    refresh();
  }, [settingsLoading, refresh]);

  return { rate: Number(settings.usd_ils_rate), loading, refresh };
}
