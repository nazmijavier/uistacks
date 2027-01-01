"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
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

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonShape = "pill" | "rounded";

type NativeButton = Omit<ComponentProps<"button">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ButtonProps extends NativeButton {
  /** One Primary per view. Destructive is for actions that delete or can't be undone. */
  variant?: ButtonVariant;
  /** 28, 32, 36, 40 and 48 px tall. */
  size?: ButtonSize;
  /** Pill is fully round; Rounded keeps soft corners. */
  shape?: ButtonShape;
  /** Shows a spinner and ignores clicks while keeping the width. The spinner takes the leading icon's place, or covers the label when there is no icon. */
  loading?: boolean;
  /** Before the label. Sized for you: 16 px at XS and SM, 20 px from MD. */
  leadingIcon?: ReactNode;
  /** After the label, e.g. a chevron. */
  trailingIcon?: ReactNode;
  /** Keys after the label, e.g. ["⌘", "↵"]. */
  shortcut?: string[];
}

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

// `end` brings the key tile as close to the end of the button as it is to its top and bottom.
const SIZES: Record<ButtonSize, { box: string; round: string; icon: string; key: string; end: string }> = {
  xs: { box: "h-7 gap-1 px-2.5 text-[12px] leading-4", round: "rounded-[10px]", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-[6px]", end: "-mr-[5px]" },
  sm: { box: "h-8 gap-1.5 px-3 text-[13px] leading-[18px]", round: "rounded-[12px]", icon: "[&_svg]:size-4", key: "h-[18px] min-w-[18px] rounded-[6px]", end: "-mr-[5px]" },
  md: { box: "h-9 gap-2 px-3.5 text-[14px] leading-5", round: "rounded-[14px]", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-[8px]", end: "-mr-1.5" },
  lg: { box: "h-10 gap-2 px-4 text-[15px] leading-5", round: "rounded-[14px]", icon: "[&_svg]:size-5", key: "h-5 min-w-5 rounded-[8px]", end: "-mr-1.5" },
  xl: { box: "h-12 gap-2 px-5 text-[16px] leading-6", round: "rounded-[16px]", icon: "[&_svg]:size-5", key: "h-[22px] min-w-[22px] rounded-[8px]", end: "-mr-[7px]" },
};

// Press tints a ::before layer that sits under the label, so every fill keeps its own colour.
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--grad-primary)] text-[var(--inverse-fg)] shadow-[var(--shadow-btn-primary)] before:bg-[var(--inverse-fg)] active:before:opacity-[0.14]",
  secondary: "bg-surface text-fg shadow-[var(--shadow-btn-secondary)] dark:bg-raised after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_18%,transparent)] dark:after:opacity-100 before:bg-fg active:before:opacity-[0.08]",
  // In Dark the drop shadows that lift Secondary don't show, so Outline loses its fill there and keeps only the line.
  outline:
    "bg-surface text-fg shadow-[0_0_0_1px_var(--border-soft)] before:bg-fg active:before:opacity-[0.08] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--border)]",
  ghost: "text-fg before:bg-fg active:before:opacity-[0.1]",
  // A deeper mix of --danger keeps the white label at AA in light (5.2:1) and dark, where --danger is lighter (5.5:1).
  destructive:
    "bg-[color-mix(in_srgb,var(--danger)_85%,black)] text-white shadow-[0_0_0_1px_rgb(0_0_0/0.08)] before:bg-black active:before:opacity-[0.16] dark:bg-[color-mix(in_srgb,var(--danger)_72%,black)]",
};

function Spinner() {
  const reduce = useReduce();
  return (
    // A plain CSS loop: under an AnimatePresence with initial={false} a Motion loop stays on its first frame.
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className="size-5"
      style={{ animation: reduce ? "button-pulse 1.4s ease-in infinite" : "button-turn 0.75s linear infinite" }}
    >
      <style>{"@keyframes button-turn{to{transform:rotate(360deg)}}@keyframes button-pulse{50%{opacity:0.4;animation-timing-function:ease-out}}"}</style>
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17.25 10A7.25 7.25 0 0 0 10 2.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A new label fades in while the button eases to its width, so what stands beside it glides along. Where the width is set from outside only the words change. */
function useGlide(reduce: boolean, icon: boolean, covered: boolean) {
  const box = useRef<HTMLButtonElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const was = useRef({ words: "", width: 0 });
  const easing = useRef<Animation>(null);
  const holding = useRef<Animation>(null);
  useLayoutEffect(() => {
    // Hidden, it has no width, and the last one stays.
    const look = new ResizeObserver(([e]) => e.contentRect.width && (was.current.width = e.borderBoxSize[0].inlineSize));
    look.observe(box.current!);
    // A label that swaps its own words drops the old ones without a render of the button.
    const read = new MutationObserver(() => (was.current.words = label.current?.textContent ?? ""));
    read.observe(box.current!, { childList: true, characterData: true, subtree: true });
    return () => {
      look.disconnect();
      read.disconnect();
    };
  }, []);
  // After every render, because only the words in it tell whether the label is a new one.
  useLayoutEffect(() => {
    const el = box.current!;
    const { words, width: from } = was.current;
    const now = label.current?.textContent ?? "";
    was.current.words = now;
    if (words === now || !from || reduce) return;
    // A number that counts changes in place.
    if (!covered && words.replace(/\d+/g, "") !== now.replace(/\d+/g, "")) label.current?.animate({ opacity: [0, 1] }, { duration: 160, delay: 80, fill: "backwards" });
    easing.current?.cancel();
    holding.current?.cancel();
    const to = parseFloat(getComputedStyle(el).width);
    if (!to || Math.abs(to - from) < 0.5) return;
    // On the way the icon keeps its place and no word stands past the edge.
    const held = { overflow: ["clip", "clip"], ...(icon && { justifyContent: ["flex-start", "flex-start"] }) };
    // Words that may take a second line keep the lines they end with.
    const room = label.current && getComputedStyle(label.current).width;
    if (room) holding.current = label.current!.animate({ minWidth: [room, room] }, 240);
    easing.current = el.animate({ width: [`${from}px`, `${to}px`], ...held }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
  });
  return { box, label };
}

export function Button({
  variant = "primary",
  size = "md",
  shape = "pill",
  loading = false,
  leadingIcon,
  trailingIcon,
  shortcut,
  type = "button",
  disabled,
  "aria-disabled": ariaDisabled,
  onClick,
  onKeyDown,
  onFocus,
  onBlur,
  children,
  className = "",
  ref,
  ...rest
}: ButtonProps) {
  const reduce = useReduce();
  const { box, label } = useGlide(reduce, Boolean(leadingIcon), loading && !leadingIcon);
  useImperativeHandle(ref, () => box.current!);
  const s = SIZES[size];
  const hasLabel = children !== undefined && children !== null && children !== false && children !== "";
  // Spinner, icon and words take turns: one is gone before the next can be seen.
  const away = { opacity: 0, scale: reduce ? 1 : 0.7, transition: { duration: 0.1 } };
  const shown = { opacity: 1, scale: 1, transition: { duration: 0.16, delay: 0.08 } };
  // Enter held down until the loading ends doesn't press a second time.
  const pressed = useRef(false);
  useEffect(() => {
    if (loading) pressed.current = true;
  }, [loading]);

  // The browser takes the focus from a disabled button, and the next Tab starts at the top of the page. So one that loads,
  // or turns off while it has the focus, is aria-disabled instead, until the focus moves on.
  const [focused, setFocused] = useState(false);
  const held = Boolean(disabled) && focused && !loading;

  return (
    <motion.button
      {...rest}
      ref={box}
      type={type}
      disabled={disabled && !loading && !held}
      aria-disabled={(disabled && (loading || held)) || ariaDisabled}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      onClick={(e) => {
        if (loading || held) return e.preventDefault();
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        if (!e.repeat) pressed.current = false;
        else if (pressed.current && e.key === "Enter") e.preventDefault();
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
      // Keep whileTap mounted: removing it mid-press (Enter starts loading) would leave the button scaled down.
      whileTap={reduce ? undefined : { scale: disabled || loading ? 1 : 0.97 }}
      transition={spring}
      className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.006em] outline-none transition-[box-shadow,color,opacity] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-[0.45] data-[loading]:pointer-events-none ${disabled ? "data-[loading]:opacity-[0.45] data-[loading]:active:before:opacity-0" : ""} ${held ? "pointer-events-none opacity-[0.45] active:before:opacity-0" : ""} ${s.box} ${shape === "pill" ? "rounded-full" : s.round} ${VARIANTS[variant]} ${className}`}
    >
      <AnimatePresence initial={false}>
        {leadingIcon && (
          // An icon that joins later, like the check beside "Saved", comes in with the words.
          <motion.span key="lead" className={`grid shrink-0 place-items-center [&>*]:[grid-area:1/1] ${s.icon}`} initial={away} animate={shown} exit={{ opacity: 0, transition: { duration: 0 } }}>
            <motion.span className="grid place-items-center" initial={false} animate={loading ? away : shown}>
              {leadingIcon}
            </motion.span>
            <AnimatePresence initial={false}>
              {loading && (
                <motion.span key="spinner" className="grid place-items-center" initial={away} animate={shown} exit={away}>
                  <Spinner />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.span>
        )}
      </AnimatePresence>
      {/* An icon-only button has no label box: an empty one would still take the gap and push the icon off centre. */}
      {(hasLabel || trailingIcon || (shortcut && shortcut.length > 0)) && (
        <motion.span
          ref={label}
          className="inline-flex items-center gap-[inherit]"
          initial={false}
          animate={{ opacity: loading && !leadingIcon ? 0 : 1 }}
          transition={loading ? away.transition : shown.transition}
        >
          {children}
          {trailingIcon && <span className={`grid shrink-0 place-items-center ${s.icon}`}>{trailingIcon}</span>}
          {shortcut && shortcut.length > 0 && (
            <kbd className={`inline-flex items-center gap-1 font-sans ${s.end}`}>
              {/* The key glyph is a 75% tint of the label and the chip a light wash of it (the wash reads the tinted colour, so 18% lands near 14%): 5:1 or better on the neutral fills. */}
              {shortcut.map((k, i) => (
                <kbd
                  key={`${k}-${i}`}
                  className={`grid place-items-center bg-[color-mix(in_srgb,currentColor_18%,transparent)] px-1 font-sans text-[12px] font-medium leading-4 text-[color-mix(in_srgb,currentColor_75%,transparent)] ${s.key}`}
                >
                  {k}
                </kbd>
              ))}
            </kbd>
          )}
        </motion.span>
      )}
      <AnimatePresence>
        {loading && !leadingIcon && (
          <motion.span key="cover" className={`absolute inset-0 grid place-items-center ${s.icon}`} initial={away} animate={shown} exit={away}>
            <Spinner />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
