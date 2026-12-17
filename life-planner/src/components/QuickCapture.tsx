"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, CalendarClock, Feather } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { parseCapture } from "@/lib/capture";
import { friendlyDay } from "@/lib/dates";
import { useSave } from "@/lib/db";
import type { InboxItem } from "@/lib/types";
import { toast } from "./Toast";
import { haptic } from "@/lib/celebrate";

export function QuickCapture() {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { save } = useSave<InboxItem>("inbox_items");
  const router = useRouter();
  const parsed = useMemo(() => (text.trim().length > 2 ? parseCapture(text) : null), [text]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const p = parseCapture(value);
    save({
      text: value,
      parsed_title: p.title,
      parsed_date: p.date,
      parsed_time: p.time,
      created_at: new Date().toISOString(),
    });
    haptic();
    setText("");
    toast("Caught — it's in your Inbox", { label: "Sort", run: () => router.push("/inbox") });
  }

  return (
    <form onSubmit={submit} className="relative">
      <div className="card flex items-center gap-2 !rounded-full py-1.5 pl-2 pr-1.5 transition-shadow focus-within:shadow-[0_0_0_4px_rgb(240_184_190/0.3),var(--shadow-card)]">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush-soft text-blush-deep" aria-hidden>
          <Feather size={17} />
        </span>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          dir="auto"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="Catch a thought — sort it later"
          aria-label="Quick capture"
          className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-faint"
        />
        <AnimatePresence>
          {text.trim() && (
            <motion.button
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              type="submit"
              aria-label="Save to Inbox"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blush to-blush-deep text-white shadow-[0_4px_12px_rgb(180_96_109/0.3)]"
            >
              <ArrowUp size={18} strokeWidth={2.5} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {parsed?.date && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-1.5 flex items-center gap-1.5 pl-5 text-xs font-medium text-sage-deep"
          >
            <CalendarClock size={13} />
            {friendlyDay(parsed.date)}
            {parsed.time && ` · ${parsed.time}`}
            <span className="text-faint">— “{parsed.title}”</span>
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}
