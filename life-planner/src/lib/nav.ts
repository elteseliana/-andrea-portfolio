import {
  CalendarDays,
  Car,
  Croissant,
  Dumbbell,
  Flame,
  GraduationCap,
  Grid3x3,
  Inbox,
  ListChecks,
  RotateCcw,
  Salad,
  Settings,
  Sparkles,
  Sun,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { Tone } from "@/components/ui";

export type NavItem = { href: string; label: string; icon: LucideIcon; tone?: Tone };
export type NavGroup = { title: string; tone: Tone; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    title: "Every day",
    tone: "sage",
    items: [
      { href: "/", label: "Today", icon: Sun },
      { href: "/plan", label: "Plan", icon: CalendarDays },
      { href: "/inbox", label: "Inbox", icon: Inbox },
      { href: "/weekly-reset", label: "Weekly Reset", icon: RotateCcw },
    ],
  },
  {
    title: "Grow",
    tone: "lavender",
    items: [
      { href: "/habits", label: "Habits", icon: Grid3x3 },
      { href: "/routines", label: "Routines", icon: ListChecks },
      { href: "/challenges", label: "Challenges", icon: Flame },
      { href: "/goals", label: "Goals", icon: Target },
      { href: "/year", label: "Your Year", icon: Sparkles },
    ],
  },
  {
    title: "Body",
    tone: "blush",
    items: [
      { href: "/training", label: "Training", icon: Dumbbell },
      { href: "/nutrition", label: "Nutrition", icon: Salad },
    ],
  },
  {
    title: "Work & money",
    tone: "butter",
    items: [
      { href: "/money", label: "Money", icon: Wallet },
      { href: "/bread-club", label: "Bread Club", icon: Croissant },
      { href: "/tutoring", label: "Tutoring", icon: Users },
      { href: "/school", label: "School", icon: GraduationCap },
      { href: "/driving", label: "Driving", icon: Car },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Settings", icon: Settings, tone: "sky" };

/** The four tabs on the phone's bottom bar (the fifth is "More"). */
export const PHONE_TABS = ["/", "/plan", "/habits", "/nutrition"];

/** Every page, each tagged with its section's pastel. */
export const ALL_ITEMS: NavItem[] = [
  ...NAV.flatMap((g) => g.items.map((i) => ({ ...i, tone: g.tone }))),
  SETTINGS_ITEM,
];

export function toneFor(href: string): Tone {
  return ALL_ITEMS.find((i) => i.href === href)?.tone ?? "sage";
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
