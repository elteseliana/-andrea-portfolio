import type { Tone } from "@/components/ui";
import type { Category } from "./types";

export const CATEGORIES: {
  id: Category;
  label: string;
  tone: Tone;
  /** Google Calendar's own colour number, used for events the planner creates. */
  googleColor: string;
  /** Fill / border / text for calendar blocks. */
  fill: string;
  edge: string;
  text: string;
}[] = [
  { id: "school", label: "School", tone: "blue", googleColor: "9", fill: "#dfe6f6", edge: "#3f5694", text: "#2c3d6b" },
  { id: "training", label: "Training", tone: "rose", googleColor: "4", fill: "#f6dfe2", edge: "#a24d5d", text: "#7d3343" },
  { id: "business", label: "Business", tone: "gold", googleColor: "5", fill: "#f5e9c8", edge: "#b38a3a", text: "#6e531a" },
  { id: "people", label: "People & chesed", tone: "plum", googleColor: "3", fill: "#efdeea", edge: "#6d2f52", text: "#5a2443" },
  { id: "rest", label: "Rest & sleep", tone: "green", googleColor: "2", fill: "#e1eadb", edge: "#2f4f3c", text: "#2a4535" },
];

export const NO_CATEGORY = { fill: "#f1ebdf", edge: "#b9ab92", text: "#4a463f" };

export const categoryMeta = (c: Category | null | undefined) => CATEGORIES.find((x) => x.id === c);

/** Words that hint at a category, English and Hebrew. Your own choice per event always wins. */
const HINTS: [Category, RegExp][] = [
  ["training", /\b(run|running|tempo|interval|long run|gym|workout|training|pilates|yoga|swim|race|stretch)\b|ריצה|אימון|כושר/i],
  ["school", /\b(school|class|lesson|test|exam|quiz|bagrut|homework|study|tutor|math|maths|english|physics|chem|history|lit)\b|מבחן|בגרות|שיעור|בית ספר|מתמטיקה|אנגלית|שיעורי בית|מורה/i],
  ["business", /\b(bread|bake|baking|delivery|deliveries|orders?|shayna|workshop|tutoring|client|invoice)\b|לחם|אפייה|משלוח|הזמנות/i],
  ["people", /\b(chesed|volunteer|visit|birthday|family|dinner with|friends?|bat mitzvah|wedding|shiur|youth|bnei akiva)\b|חסד|התנדבות|יום הולדת|משפחה|חתונה/i],
  ["rest", /\b(sleep|nap|rest|bed|bedtime|wind down|shabbat|relax|spa)\b|שינה|מנוחה|שבת/i],
];

export function guessCategory(title: string): Category | null {
  for (const [cat, re] of HINTS) if (re.test(title)) return cat;
  return null;
}

/** Map a Google colour number back to a category (for planner-created events recoloured in Google). */
export function categoryFromGoogleColor(colorId: string | null | undefined): Category | null {
  return CATEGORIES.find((c) => c.googleColor === colorId)?.id ?? null;
}
