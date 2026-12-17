"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";

type T = { id: number; text: string; action?: { label: string; run: () => void } };
let push: ((t: Omit<T, "id">) => void) | null = null;

/** Show a short message at the bottom of the screen. */
export function toast(text: string, action?: T["action"]) {
  push?.({ text, action });
}

export function ToastHost() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    push = (t) => {
      const id = Date.now() + Math.random();
      setItems([{ ...t, id }]); // newest only, so toasts never pile up over buttons
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 3200);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-white bg-white/90 px-4 py-2.5 text-sm font-medium text-ink shadow-[var(--shadow-lift)] backdrop-blur-xl"
          >
            <span className="grid size-6 place-items-center rounded-full bg-gradient-to-br from-sage to-sage-deep text-white">
              <Check size={13} strokeWidth={3} />
            </span>
            <span dir="auto">{t.text}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action!.run();
                  setItems((s) => s.filter((x) => x.id !== t.id));
                }}
                className="rounded-full bg-blush-soft px-2.5 py-0.5 font-semibold text-blush-deep"
              >
                {t.action.label}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
