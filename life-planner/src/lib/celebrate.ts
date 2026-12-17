"use client";
import confetti from "canvas-confetti";

const COLORS = ["#F0B8BE", "#8FB394", "#F6DF84", "#BDB3E6", "#A9CDE6"];

/** A small, quick burst — for finishing a goal, a challenge day, all of today's tasks. */
export function celebrate(origin?: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti({
    particleCount: 70,
    spread: 70,
    startVelocity: 32,
    ticks: 140,
    scalar: 0.9,
    colors: COLORS,
    origin: origin ?? { x: 0.5, y: 0.6 },
    disableForReducedMotion: true,
  });
}

/** Burst from an element (e.g. the checkbox you just tapped). */
export function celebrateFrom(el: Element | null) {
  if (!el) return celebrate();
  const r = el.getBoundingClientRect();
  celebrate({ x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight });
}

export function haptic(ms = 10) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(ms);
}
