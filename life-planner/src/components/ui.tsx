"use client";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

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
        <h1 className="title-serif text-[2.1rem] leading-none text-navy md:text-[2.6rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function Card({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("card p-4 md:p-5", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-[0.95rem] font-semibold text-navy">{title}</h2>}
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
        size === "md" ? "min-h-11 px-4 text-sm" : "min-h-9 px-3 text-[0.8rem]",
        variant === "primary" && "bg-court text-white shadow-sm hover:bg-court-dark",
        variant === "soft" && "bg-court-soft text-court hover:bg-[#d9e8de]",
        variant === "ghost" && "text-muted hover:bg-mist hover:text-navy",
        variant === "danger" && "text-clay hover:bg-clay-soft",
        className,
      )}
    />
  );
}

export function EmptyState({
  icon,
  title,
  line,
  actionLabel,
  onAction,
}: {
  icon?: ReactNode;
  title: string;
  line: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-full bg-court-soft text-court">{icon}</div>}
      <p className="title-serif text-xl text-navy">{title}</p>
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
      whileTap={{ scale: 0.82 }}
      onClick={(e) => onToggle(e.currentTarget)}
      className={clsx(
        "grid shrink-0 place-items-center rounded-full border-2 transition-colors",
        checked ? "border-court bg-court" : "border-[#c9cdd6] bg-white hover:border-court",
      )}
      style={{ width: size, height: size }}
    >
      <motion.svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="#D8F04A"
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
        checked ? "bg-court" : "bg-[#d5d8df]",
      )}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
        className={clsx(
          "absolute top-1 size-5 rounded-full shadow",
          checked ? "right-1 bg-ball" : "left-1 bg-white",
        )}
      />
    </button>
  );
}

/** A progress bar that fills smoothly. */
export function Progress({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={clsx("h-2.5 overflow-hidden rounded-full bg-mist", className)}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-court to-[#5c9b62]"
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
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
