"use client";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Tone = "green" | "rose" | "gold" | "plum" | "blue";

/** Background + icon colours for each pastel. */
export const TONE: Record<Tone, { soft: string; deep: string; card: string }> = {
  green: { soft: "bg-green-soft", deep: "text-green-deep", card: "tone-green" },
  rose: { soft: "bg-rose-soft", deep: "text-rose-deep", card: "tone-rose" },
  gold: { soft: "bg-gold-soft", deep: "text-gold-deep", card: "tone-gold" },
  plum: { soft: "bg-plum-soft", deep: "text-plum-deep", card: "tone-plum" },
  blue: { soft: "bg-blue-soft", deep: "text-blue-deep", card: "tone-blue" },
};

/** A little round pastel bubble holding an icon. */
export function IconBubble({ tone = "green", children, size = "md" }: { tone?: Tone; children: ReactNode; size?: "sm" | "md" | "lg" }) {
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
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="title-serif text-[2.4rem] leading-none text-ink md:text-[2.9rem]">{title}</h1>
        <Flourish />
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** A small hand-drawn sprig under page titles. */
export function Flourish({ className }: { className?: string }) {
  return (
    <svg width="96" height="14" viewBox="0 0 96 14" aria-hidden className={clsx("mt-1.5 text-green", className)}>
      <path d="M2 7c18-4 30 4 46 0s28-4 46 0" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M48 7c-3-4-7-5-10-4 2 3 6 4 10 4zm0 0c3-4 7-5 10-4-2 3-6 4-10 4z" fill="#d595a0" />
      <circle cx="48" cy="7" r="1.8" fill="#cfa756" />
    </svg>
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
                <IconBubble tone={tone ?? "green"} size="sm">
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
        variant === "primary" && "bg-green-deep text-[#fffcf5] shadow-[0_4px_12px_rgb(47_79_60/0.25)] hover:bg-green-ink",
        variant === "soft" && "bg-green-soft text-green-deep hover:bg-[#d6e0cc]",
        variant === "ghost" && "text-muted hover:bg-mist hover:text-ink",
        variant === "danger" && "text-rose-deep hover:bg-rose-soft",
        className,
      )}
    />
  );
}

export function EmptyState({
  icon,
  tone = "green",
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
      <p className="title-serif text-[1.5rem] text-ink">{title}</p>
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
          ? "border-green-deep bg-green-deep shadow-[0_3px_10px_rgb(47_79_60/0.25)]"
          : "border-[#cfc3ad] bg-card hover:border-green-deep",
      )}
      style={{ width: size, height: size }}
    >
      <motion.svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="#F4EAD0"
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
        checked ? "bg-green-deep" : "bg-[#ddd2bf]",
      )}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
        className={clsx("absolute top-1 size-5 rounded-full bg-[#fffcf5] shadow", checked ? "right-1" : "left-1")}
      />
    </button>
  );
}

const BAR: Record<Tone, string> = {
  green: "#2f4f3c",
  rose: "#a24d5d",
  gold: "#b38a3a",
  plum: "#6d2f52",
  blue: "#3f5694",
};

/** A progress bar that fills smoothly. */
export function Progress({ value, className, tone = "green" }: { value: number; className?: string; tone?: Tone }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={clsx("h-2.5 overflow-hidden rounded-full border border-line bg-mist", className)}>
      <motion.div
        className="h-full rounded-full"
        style={{
          backgroundColor: BAR[tone],
          backgroundImage: "repeating-linear-gradient(115deg, rgb(255 252 245 / 0.22) 0 6px, transparent 6px 12px)",
        }}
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
