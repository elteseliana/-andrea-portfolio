"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useRows } from "@/lib/db";
import { ALL_ITEMS, NAV, PHONE_TABS, SETTINGS_ITEM, isActive, type NavItem } from "@/lib/nav";
import { QuickCapture } from "./QuickCapture";
import { OnlineBadge } from "./OnlineBadge";

function useInboxCount() {
  const { data } = useRows<{ id: string }>("inbox_items");
  return data?.length ?? 0;
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="ml-auto min-w-5 rounded-full bg-ball px-1.5 text-center text-[0.7rem] font-bold leading-5 text-navy">
      {n}
    </span>
  );
}

function SideLink({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={clsx(
        "relative flex items-center gap-3 rounded-xl px-3 py-2 text-[0.9rem] transition",
        active ? "bg-court text-white" : "text-muted hover:bg-mist hover:text-navy",
      )}
    >
      <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-ball" : ""} />
      <span>{item.label}</span>
      {badge ? <Badge n={badge} /> : null}
    </Link>
  );
}

function Sidebar({ pathname, inbox }: { pathname: string; inbox: number }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-white/60 px-3 py-6 backdrop-blur md:flex">
      <Link href="/" className="mb-6 flex items-center gap-2.5 px-3">
        <Logo />
        <span className="title-serif text-2xl text-navy">Life Planner</span>
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto">
        {NAV.map((g) => (
          <div key={g.title}>
            <p className="mb-1 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-faint">
              {g.title}
            </p>
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <SideLink
                  key={it.href}
                  item={it}
                  active={isActive(pathname, it.href)}
                  badge={it.href === "/inbox" ? inbox : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-line pt-3">
        <SideLink item={SETTINGS_ITEM} active={isActive(pathname, "/settings")} />
      </div>
    </aside>
  );
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#2F6B4F" />
      <circle cx="32" cy="32" r="17" fill="#D8F04A" />
      <path d="M17.5 24c7 3 7 13 0 16M46.5 24c-7 3-7 13 0 16" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function BottomNav({ pathname, onMore, moreOpen }: { pathname: string; onMore: () => void; moreOpen: boolean }) {
  const tabs = PHONE_TABS.map((h) => ALL_ITEMS.find((i) => i.href === h)!);
  const inTabs = tabs.some((t) => isActive(pathname, t.href));
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur-lg md:hidden">
      <div className="grid grid-cols-5">
        {tabs.map((t) => {
          const active = isActive(pathname, t.href) && !moreOpen;
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={clsx("relative flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[0.68rem] font-medium", active ? "text-court" : "text-faint")}
            >
              {active && <motion.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-court" />}
              <Icon size={22} strokeWidth={active ? 2.2 : 1.7} />
              {t.label}
            </Link>
          );
        })}
        <button
          onClick={onMore}
          className={clsx(
            "relative flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[0.68rem] font-medium",
            moreOpen || !inTabs ? "text-court" : "text-faint",
          )}
        >
          {(moreOpen || !inTabs) && <motion.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-court" />}
          <MoreHorizontal size={22} />
          More
        </button>
      </div>
    </nav>
  );
}

function MoreSheet({ open, onClose, pathname, inbox }: { open: boolean; onClose: () => void; pathname: string; inbox: number }) {
  const items = [...NAV.flatMap((g) => g.items).filter((i) => !PHONE_TABS.includes(i.href)), SETTINGS_ITEM];
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-navy/25 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-label="More pages"
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-[var(--shadow-lift)] md:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 80 && onClose()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <div className="mb-2 flex items-center justify-between">
              <p className="title-serif text-2xl">More</p>
              <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full text-muted">
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {items.map((it) => {
                const Icon = it.icon;
                const active = isActive(pathname, it.href);
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    onClick={onClose}
                    className={clsx(
                      "relative flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3.5 text-[0.78rem] font-medium",
                      active ? "bg-court text-white" : "card text-navy",
                    )}
                  >
                    <Icon size={22} className={active ? "text-ball" : "text-court"} />
                    {it.label}
                    {it.href === "/inbox" && inbox > 0 && (
                      <span className="absolute right-2 top-2 min-w-5 rounded-full bg-ball px-1 text-center text-[0.68rem] font-bold leading-5 text-navy">
                        {inbox}
                      </span>
                    )}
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
        <div className="pt-safe mx-auto w-full max-w-5xl px-4 pb-28 md:px-8 md:pb-12">
          <div className="sticky top-0 z-30 -mx-4 bg-paper/85 px-4 pb-3 pt-3 backdrop-blur-md md:static md:mx-0 md:bg-transparent md:px-0 md:pt-6 md:backdrop-blur-none">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <QuickCapture />
              </div>
              <OnlineBadge />
            </div>
          </div>
          <main className="pt-2 md:pt-4">{children}</main>
        </div>
      </div>
      <BottomNav pathname={pathname} onMore={() => setMore((m) => !m)} moreOpen={more} />
      <MoreSheet open={more} onClose={() => setMore(false)} pathname={pathname} inbox={inbox} />
    </div>
  );
}
