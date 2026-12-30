"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { Zap } from "lucide-react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const prefers = useCalm();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/** The same setting from the first browser render on, for what neither the server nor the first render draws: how long an entrance takes. */
function useCalm() {
  const reducedByConfig = useReducedMotionConfig();
  return Boolean(useReducedMotion() || reducedByConfig);
}

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "pro";
export type BadgeVariant = "soft" | "outline" | "solid";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends ComponentProps<"span"> {
  /** Pro is the plan marker: green, with a bolt. */
  tone?: BadgeTone;
  /** The Figma "Style" axis. Use Outline on a tinted row, where Soft would disappear. */
  variant?: BadgeVariant;
  /** 18, 20 and 24 px tall. */
  size?: BadgeSize;
  /** A dot before the label. */
  dot?: boolean;
  /** An icon before the label, in place of the dot. */
  icon?: ReactNode;
  /** Announce label changes to screen readers (for a status that updates, e.g. "Syncing" to "Synced"). */
  live?: boolean;
}

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

// Each tone is a set of variables built from the UI Stacks tokens. Text mixes the hue with --fg,
// so it reads on the soft fill in light and dark.
const hue = (token: string, text: string, solid: string, on: string) =>
  ({
    "--tone": `var(${token})`,
    "--tone-soft": `var(${token}-soft)`,
    "--tone-text": text,
    "--tone-edge": `color-mix(in srgb, var(${token}) 38%, transparent)`,
    "--tone-solid": solid,
    "--tone-on": on,
  }) as CSSProperties;

const mixFg = (token: string, pct: number) => `color-mix(in srgb, var(${token}) ${pct}%, var(--fg))`;

const TONES: Record<BadgeTone, CSSProperties> = {
  neutral: {
    "--tone": "var(--fg-subtle)",
    "--tone-soft": "color-mix(in srgb, var(--fg) 6%, transparent)",
    "--tone-text": "var(--fg-muted)",
    "--tone-edge": "var(--border-soft)",
    "--tone-solid": "var(--inverse)",
    "--tone-on": "var(--inverse-fg)",
  } as CSSProperties,
  // Solid fills follow one rule per mode: deep with light text in Light, light with dark text in Dark.
  accent: hue("--select", "var(--select-text)", "var(--select-text)", "var(--inverse-fg)"),
  success: hue("--success", mixFg("--success", 62), mixFg("--success", 80), "var(--inverse-fg)"),
  warning: hue("--warning", mixFg("--warning", 62), "var(--warning)", "color-mix(in srgb, var(--warning) 25%, black)"),
  danger: hue("--danger", mixFg("--danger", 62), mixFg("--danger", 80), "var(--inverse-fg)"),
  pro: hue("--success", mixFg("--success", 62), mixFg("--success", 80), "var(--inverse-fg)"),
};

const VARIANTS: Record<BadgeVariant, string> = {
  soft: "bg-[var(--tone-soft)] text-[color:var(--tone-text)]",
  outline: "bg-surface text-[color:var(--tone-text)] shadow-[inset_0_0_0_1px_var(--tone-edge)]",
  solid: "bg-[var(--tone-solid)] text-[color:var(--tone-on)]",
};

const SIZES: Record<BadgeSize, { box: string; dot: number; icon: string }> = {
  sm: { box: "h-[18px] gap-1 px-1.5 text-[12px] leading-4", dot: 6, icon: "[&_svg]:size-3" },
  md: { box: "h-5 gap-1 px-2 text-[12px] leading-4", dot: 6, icon: "[&_svg]:size-3.5" },
  lg: { box: "h-6 gap-1.5 px-2.5 text-[13px] leading-5", dot: 8, icon: "[&_svg]:size-4" },
};

/** The pill eases to the width of a new label. It is a real width, so its neighbors move along and a pill at the end of a row stays there. */
function useGlide(reduce: boolean) {
  const box = useRef<HTMLSpanElement>(null);
  const was = useRef({ words: "", width: 0 });
  const easing = useRef<Animation>(null);
  useLayoutEffect(() => {
    // Hidden, it has no width, and the last one stays.
    const look = new ResizeObserver(([e]) => e.contentRect.width && (was.current.width = e.borderBoxSize[0].inlineSize));
    look.observe(box.current!);
    return () => look.disconnect();
  }, []);
  // After every render, because only the words in it tell whether the label is a new one.
  useLayoutEffect(() => {
    const el = box.current!;
    const { words, width: from } = was.current;
    was.current.words = el.textContent;
    if (words === el.textContent || !from || reduce) return;
    easing.current?.cancel();
    const to = parseFloat(getComputedStyle(el).width);
    if (to && Math.abs(to - from) > 0.5) easing.current = el.animate({ width: [`${from}px`, `${to}px`] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
  });
  return box;
}

export function Badge({ tone = "neutral", variant = "soft", size = "md", dot = false, icon, live = false, children, className = "", style, ref, ...rest }: BadgeProps) {
  const reduce = useReduce();
  const calm = useCalm();
  const box = useGlide(reduce);
  useImperativeHandle(ref, () => box.current!);
  const s = SIZES[size];
  const lead = icon ?? (tone === "pro" ? <Zap fill="currentColor" strokeWidth={1.5} /> : null);
  // A new label slides in; a changed number in it ("3 new" to "4 new"), or any other content, just updates in place.
  const labelKey = typeof children === "string" ? children.replace(/\d+/g, "#") : "label";

  return (
    <span
      {...rest}
      ref={box}
      style={{ ...TONES[tone], borderRadius: 9999, ...style }}
      className={`relative inline-flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-200 ${s.box} ${VARIANTS[variant]} ${className}`}
    >
      {lead ? (
        <span className={`grid shrink-0 place-items-center ${s.icon}`}>{lead}</span>
      ) : dot ? (
        // An SVG circle stays round at any zoom.
        <motion.svg
          key={tone}
          aria-hidden
          width={s.dot}
          height={s.dot}
          viewBox="0 0 8 8"
          className={`shrink-0 ${variant === "soft" ? "text-[var(--tone)]" : ""}`}
          initial={reduce ? false : { scale: 0.3 }}
          animate={{ scale: 1 }}
          transition={calm ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 20 }}
        >
          <circle cx={4} cy={4} r={4} fill="currentColor" />
        </motion.svg>
      ) : null}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={labelKey}
          // With `live`, the sr-only copy below is what assistive tech reads (the exiting label would be read twice).
          aria-hidden={live || undefined}
          // The old label is gone before the new one can be read.
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { ...spring, opacity: { duration: 0.16, delay: 0.08 } } }}
          exit={{ opacity: 0, y: reduce ? 0 : -8, transition: reduce ? { duration: 0 } : { ...spring, opacity: { duration: 0.1 } } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
      {live && (
        <span className="sr-only" role="status" aria-live="polite">
          {children}
        </span>
      )}
    </span>
  );
}
