"use client";

import { isValidElement, useState, useSyncExternalStore } from "react";
import type { ComponentProps, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useReducedMotionConfig } from "motion/react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export type IconButtonVariant = "solid" | "outline" | "ghost" | "soft";
export type IconButtonShape = "circle" | "square";
export type IconButtonSize = "xs" | "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface IconButtonProps extends NativeButton {
  /** Required: the button has no visible text. Mention the indicator too, e.g. "Notifications, 3 unread". */
  "aria-label": string;
  /** The glyph. Sized for you: 16 px at XS, 20 px from SM. */
  children: ReactNode;
  /** The Figma "Style" axis. */
  variant?: IconButtonVariant;
  shape?: IconButtonShape;
  /** 28, 32, 36 and 40 px. */
  size?: IconButtonSize;
  /** A small dot in the top corner, e.g. unread notifications. It pops in and out. */
  indicator?: boolean;
}

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

const SIZES: Record<IconButtonSize, { box: string; round: string; dot: string }> = {
  xs: { box: "size-7 [&_svg]:size-4", round: "rounded-[10px]", dot: "right-0.5 top-0.5 size-[7px]" },
  sm: { box: "size-8 [&_svg]:size-5", round: "rounded-[12px]", dot: "right-0.5 top-0.5 size-2" },
  md: { box: "size-9 [&_svg]:size-5", round: "rounded-[14px]", dot: "right-[3px] top-[3px] size-2" },
  lg: { box: "size-10 [&_svg]:size-5", round: "rounded-[14px]", dot: "right-[3px] top-[3px] size-2.5" },
};

// Press tints a ::before layer under the glyph, so each fill keeps its colour.
const VARIANTS: Record<IconButtonVariant, string> = {
  solid:
    "bg-[image:var(--grad-primary)] text-[var(--inverse-fg)] shadow-[var(--shadow-btn-primary)] before:bg-[var(--inverse-fg)] active:before:opacity-[0.14]",
  // In Dark a surface fill reads like Soft, so Outline keeps only its line there (as on Button).
  outline:
    "bg-surface text-fg shadow-[0_0_0_1px_var(--border-soft)] before:bg-fg active:before:opacity-[0.08] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--border)]",
  ghost: "text-fg-muted before:bg-fg hover:text-fg active:before:opacity-[0.1]",
  soft: "bg-muted text-fg before:bg-fg active:before:opacity-[0.1]",
};

export function IconButton({
  variant = "ghost",
  shape = "circle",
  size = "md",
  indicator = false,
  type = "button",
  disabled,
  "aria-disabled": ariaDisabled,
  onClick,
  onKeyDown,
  onFocus,
  onBlur,
  children,
  className = "",
  ...rest
}: IconButtonProps) {
  const reduce = useReduce();
  const s = SIZES[size];
  // A new glyph takes the same cell. Changing only its fill or stroke keeps the existing glyph.
  const glyph = isValidElement(children) ? children.type : null;
  const [last, setLast] = useState({ glyph, id: 0 });
  if (last.glyph !== glyph) setLast({ glyph, id: last.id + 1 });

  // The browser takes the focus from a disabled button, and the next Tab starts at the top of the page. So one that turns
  // off while it has the focus is aria-disabled instead, until the focus moves on.
  const [focused, setFocused] = useState(false);
  const held = Boolean(disabled) && focused;

  return (
    <motion.button
      {...rest}
      type={type}
      disabled={disabled && !held}
      aria-disabled={held || ariaDisabled}
      onClick={(e) => {
        if (held) return e.preventDefault();
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        // Enter that is held down presses once.
        if (e.repeat && e.key === "Enter") e.preventDefault();
        onKeyDown?.(e);
      }}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        // Another window in front sends a blur too, but the button still has the focus there.
        setFocused(document.activeElement === e.currentTarget);
        onBlur?.(e);
      }}
      whileTap={{ scale: reduce || disabled ? 1 : 0.97 }}
      transition={spring}
      className={`relative isolate inline-grid shrink-0 select-none place-items-center outline-none transition-[box-shadow,color,opacity] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-[0.45] ${held ? "pointer-events-none opacity-[0.45] active:before:opacity-0" : ""} ${s.box} ${shape === "circle" ? "rounded-full" : s.round} ${VARIANTS[variant]} ${className}`}
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={last.id}
          className="grid place-items-center [grid-area:1/1]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: reduce ? { duration: 0 } : { delay: 0.1, duration: 0.14 } }}
          exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {indicator && (
          <motion.span
            key="indicator"
            aria-hidden
            className={`absolute rounded-full bg-danger ring-2 ring-[var(--surface)] ${s.dot}`}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7, transition: { duration: reduce ? 0 : 0.12 } }}
            transition={{ duration: reduce ? 0 : 0.18, ease: [0.4, 0, 0.1, 1] }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}
