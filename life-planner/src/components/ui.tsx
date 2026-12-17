"use client";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Tone = "sage" | "blush" | "butter" | "lavender" | "sky";

/** Background + icon colours for each pastel. */
export const TONE: Record<Tone, { soft: string; deep: string; card: string }> = {
  sage: { soft: "bg-sage-soft", deep: "text-sage-deep", card: "tone-sage" },
  blush: { soft: "bg-blush-soft", deep: "text-blush-deep", card: "tone-blush" },
  butter: { soft: "bg-butter-soft", deep: "text-butter-deep", card: "tone-butter" },
  lavender: { soft: "bg-lavender-soft", deep: "text-lavender-deep", card: "tone-lavender" },
  sky: { soft: "bg-sky-soft", deep: "text-sky-deep", card: "tone-sky" },
};

/** A little round pastel bubble holding an icon. */
export function IconBubble({ tone = "sage", children, size = "md" }: { tone?: Tone; children: ReactNode; size?: "sm" | "md" | "lg" }) {
  return (
    <span
      className={clsx(
        "grid shrink-0 place-items-center rounded-full",
        TONE[tone].soft,
        TONE[tone].deep,
        size === "sm" && "size-8",
        size === "md" && "size-10",
        size === "lg" && "size-12",
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  emoji,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  emoji?: string;
}) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="title-serif flex items-center gap-2 text-[2.3rem] leading-none text-ink md:text-[2.8rem]">
          {title}
          {emoji && <span className="text-[1.6rem] md:text-[2rem]" aria-hidden>{emoji}</span>}
        </h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function Card({
  title,
  icon,
  tone,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("card p-4 md:p-5", tone && TONE[tone].card, className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && (
            <h2 className="flex items-center gap-2.5 text-[0.98rem] font-semibold text-ink">
              {icon && (
                <IconBubble tone={tone ?? "sage"} size="sm">
                  {icon}
                </IconBubble>
              )}
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft" | "danger";
  size?: "sm" | "md";
};

export function Button({ variant = "primary", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={clsx(
        "inline-flex select-none items-center justify-center gap-1.5 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-50",
        size === "md" ? "min-h-11 px-5 text-sm" : "min-h-9 px-3.5 text-[0.8rem]",
        variant === "primary" && "bg-sage-deep text-white shadow-[0_6px_16px_rgb(79_115_86/0.25)] hover:bg-sage-ink",
        variant === "soft" && "bg-sage-soft text-sage-deep hover:bg-[#d8e8d5]",
        variant === "ghost" && "text-muted hover:bg-mist hover:text-ink",
        variant === "danger" && "text-blush-deep hover:bg-blush-soft",
        className,
      )}
    />
  );
}

export function EmptyState({
  icon,
  tone = "sage",
  title,
  line,
  actionLabel,
  onAction,
}: {
  icon?: ReactNode;
  tone?: Tone;
  title: string;
  line: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-7 text-center">
      {icon && (
        <div className="mb-3">
          <IconBubble tone={tone} size="lg">
            {icon}
          </IconBubble>
        </div>
      )}
      <p className="title-serif text-[1.45rem] text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{line}</p>
      {actionLabel && onAction && (
        <Button className="mt-4" onClick={onAction}>
          <Plus size={16} /> {actionLabel}
        </Button>
      )}
    </div>
  );
}

/** Round check-off button with a satisfying pop. */
export function CheckButton({
  checked,
  onToggle,
  label,
  size = 26,
}: {
  checked: boolean;
  onToggle: (el: HTMLButtonElement) => void;
  label: string;
  size?: number;
}) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      whileTap={{ scale: 0.8 }}
      animate={checked ? { scale: [1, 1.18, 1] } : { scale: 1 }}
      transition={{ duration: 0.28 }}
      onClick={(e) => onToggle(e.currentTarget)}
      className={clsx(
        "grid shrink-0 place-items-center rounded-full border-2 transition-colors",
        checked
          ? "border-transparent bg-gradient-to-br from-sage to-sage-deep shadow-[0_3px_10px_rgb(79_115_86/0.3)]"
          : "border-[#D9D3DF] bg-white hover:border-sage",
      )}
      style={{ width: size, height: size }}
    >
      <motion.svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="#FFFFFF"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      </motion.svg>
    </motion.button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors",
        checked ? "bg-gradient-to-r from-sage to-sage-deep" : "bg-[#E2DCE6]",
      )}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
        className={clsx("absolute top-1 size-5 rounded-full bg-white shadow", checked ? "right-1" : "left-1")}
      />
    </button>
  );
}

const BAR: Record<Tone, string> = {
  sage: "from-sage to-[#b9d4a8]",
  blush: "from-blush to-[#f6cfa8]",
  butter: "from-butter to-[#f3c77a]",
  lavender: "from-lavender to-blush",
  sky: "from-sky to-lavender",
};

/** A progress bar that fills smoothly. */
export function Progress({ value, className, tone = "sage" }: { value: number; className?: string; tone?: Tone }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={clsx("h-2.5 overflow-hidden rounded-full bg-mist", className)}>
      <motion.div
        className={clsx("h-full rounded-full bg-gradient-to-r", BAR[tone])}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
