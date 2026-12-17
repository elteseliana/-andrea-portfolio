"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useRows } from "@/lib/db";
import { ALL_ITEMS, NAV, PHONE_TABS, SETTINGS_ITEM, isActive, type NavItem } from "@/lib/nav";
import { OnlineBadge } from "./OnlineBadge";
import { QuickCapture } from "./QuickCapture";
import { TONE, type Tone } from "./ui";

const DOT: Record<Tone, string> = {
  sage: "bg-sage",
  blush: "bg-blush",
  butter: "bg-butter",
  lavender: "bg-lavender",
  sky: "bg-sky",
};

function useInboxCount() {
  const { data } = useRows<{ id: string }>("inbox_items");
  return data?.length ?? 0;
}

function Badge({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span
      className={clsx(
        "min-w-5 rounded-full bg-blush px-1.5 text-center text-[0.7rem] font-bold leading-5 text-white",
        className,
      )}
    >
      {n}
    </span>
  );
}

function SideLink({ item, tone, active, badge }: { item: NavItem; tone: Tone; active: boolean; badge?: number }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={clsx(
        "relative flex items-center gap-3 rounded-2xl px-2.5 py-1.5 text-[0.9rem] transition",
        active ? "bg-white font-semibold text-ink shadow-[var(--shadow-card)]" : "text-muted hover:bg-white/60 hover:text-ink",
      )}
    >
      <span
        className={clsx(
          "grid size-8 place-items-center rounded-full transition",
          active ? [TONE[tone].soft, TONE[tone].deep] : [TONE[tone].deep, "opacity-60"],
        )}
      >
        <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
      </span>
      <span>{item.label}</span>
      {badge ? <Badge n={badge} className="ml-auto" /> : null}
    </Link>
  );
}

function Sidebar({ pathname, inbox }: { pathname: string; inbox: number }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col px-4 py-6 md:flex">
      <Link href="/" className="mb-7 flex items-center gap-2.5 px-2">
        <Logo />
        <span className="title-serif text-[1.65rem] text-ink">Life Planner</span>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto pr-1">
        {NAV.map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 flex items-center gap-2 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-faint">
              <span className={clsx("size-1.5 rounded-full", DOT[g.tone])} />
              {g.title}
            </p>
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <SideLink
                  key={it.href}
                  item={it}
                  tone={g.tone}
                  active={isActive(pathname, it.href)}
                  badge={it.href === "/inbox" ? inbox : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="pt-3">
        <SideLink item={SETTINGS_ITEM} tone="sky" active={isActive(pathname, "/settings")} />
      </div>
    </aside>
  );
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lp-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#CFE4CB" />
          <stop offset="0.55" stopColor="#F8D6DA" />
          <stop offset="1" stopColor="#FBE9B0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="20" fill="url(#lp-logo)" />
      <circle cx="32" cy="32" r="18" fill="#fff" />
      <path d="M18.5 24.5c6.5 3 6.5 12 0 15M45.5 24.5c-6.5 3-6.5 12 0 15" stroke="#8FB394" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Floating, rounded tab bar for phones. */
function BottomNav({ pathname, onMore, moreOpen }: { pathname: string; onMore: () => void; moreOpen: boolean }) {
  const tabs = PHONE_TABS.map((h) => ALL_ITEMS.find((i) => i.href === h)!);
  const inTabs = tabs.some((t) => isActive(pathname, t.href));
  const moreActive = moreOpen || !inTabs;

  const tab = (active: boolean, tone: Tone, icon: ReactNode, label: string) => (
    <span className="relative flex flex-col items-center gap-0.5 py-1.5">
      {active && (
        <motion.span
          layoutId="tab-pill"
          transition={{ type: "spring", stiffness: 500, damping: 36 }}
          className={clsx("absolute inset-x-1 inset-y-0 rounded-[18px]", TONE[tone].soft)}
        />
      )}
      <span className={clsx("relative", active ? TONE[tone].deep : "text-faint")}>{icon}</span>
      <span className={clsx("relative text-[0.66rem] font-semibold", active ? "text-ink" : "text-faint")}>
        {label}
      </span>
    </span>
  );

  return (
    <nav className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.6rem)] z-40 md:hidden">
      <div className="grid grid-cols-5 rounded-[26px] border border-white/80 bg-white/80 p-1.5 shadow-[var(--shadow-lift)] backdrop-blur-xl">
        {tabs.map((t) => {
          const active = isActive(pathname, t.href) && !moreOpen;
          const Icon = t.icon;
          return (
            <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
              {tab(active, t.tone ?? "sage", <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />, t.label)}
            </Link>
          );
        })}
        <button onClick={onMore} aria-expanded={moreOpen}>
          {tab(moreActive, "lavender", <MoreHorizontal size={21} />, "More")}
        </button>
      </div>
    </nav>
  );
}

function MoreSheet({ open, onClose, pathname, inbox }: { open: boolean; onClose: () => void; pathname: string; inbox: number }) {
  // One even grid, each tile tinted with its section's pastel.
  const items = [
    ...NAV.flatMap((g) => g.items.filter((i) => !PHONE_TABS.includes(i.href)).map((item) => ({ item, tone: g.tone }))),
    { item: SETTINGS_ITEM, tone: "sky" as Tone },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-[2px] md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-label="More pages"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[32px] bg-paper px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3 shadow-[var(--shadow-lift)] md:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 80 && onClose()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
            <div className="mb-1 flex items-center justify-between">
              <p className="title-serif text-[1.8rem] text-ink">Everything else</p>
              <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-white text-muted shadow-sm">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {items.map(({ item: it, tone }) => {
                const Icon = it.icon;
                const active = isActive(pathname, it.href);
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    onClick={onClose}
                    className={clsx(
                      "card relative flex flex-col items-center gap-2 px-2 py-3.5 text-[0.78rem] font-semibold text-ink transition active:scale-95",
                      TONE[tone].card,
                      active && "ring-2 ring-white shadow-[var(--shadow-lift)]",
                    )}
                  >
                    <span className={clsx("grid size-11 place-items-center rounded-full", TONE[tone].soft, TONE[tone].deep)}>
                      <Icon size={21} />
                    </span>
                    {it.label}
                    {it.href === "/inbox" && <Badge n={inbox} className="absolute right-2 top-2" />}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const inbox = useInboxCount();

  return (
    <div className="flex min-h-dvh">
      <Sidebar pathname={pathname} inbox={inbox} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-5xl px-4 pb-32 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:px-8 md:pb-12 md:pt-6">
          <div className="mb-4 flex items-start gap-2 md:mb-6">
            <div className="min-w-0 flex-1">
              <QuickCapture />
            </div>
            <OnlineBadge />
          </div>
          <main>{children}</main>
        </div>
      </div>
      <BottomNav pathname={pathname} onMore={() => setMore((m) => !m)} moreOpen={more} />
      <MoreSheet open={more} onClose={() => setMore(false)} pathname={pathname} inbox={inbox} />
    </div>
  );
}
