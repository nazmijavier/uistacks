"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { CircleAlert } from "lucide-react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Right side of a card, e.g. a price. */
  meta?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The question above the options. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message under the options. Setting it turns the radios red. */
  error?: ReactNode;
  /** Mark the group without a message. `error` wins over this. */
  validation?: "none" | "error";
  size?: "md" | "sm";
  /** List: a radio with its text. Cards: one bordered card per option. */
  layout?: "list" | "cards";
  orientation?: "vertical" | "horizontal";
  /** Adds a hidden input so the value posts with a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  /** Name the group when there is no visible label. */
  "aria-label"?: string;
}

const spring = { type: "spring", stiffness: 520, damping: 34 } as const;
const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

/** One wording of the error. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, children }: { reduce: boolean; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span
      inert={!here}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
      className="flex min-w-0 items-center gap-1.5 self-start pt-2 [&[inert]]:absolute [&[inert]]:inset-x-0"
    >
      {children}
    </motion.span>
  );
}

/** The error under the options. A new wording takes the place of the old one, and the height eases from one to the other. */
function Message({ id, words, reduce }: { id: string; words: ReactNode; reduce: boolean }) {
  const box = useRef<HTMLParagraphElement>(null);
  const tall = useRef(0);
  const easing = useRef<Animation>(null);
  const goal = useRef(0);
  useEffect(() => {
    const el = box.current!;
    // Hidden, it has no size, and the last one stays.
    const look = new ResizeObserver(() => el.offsetWidth && (tall.current = el.offsetHeight));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = box.current!;
    const from = tall.current;
    let to = 0;
    // The old height holds while the new one is measured. Without it the text below would hop.
    if (from) el.style.height = `${from}px`;
    for (const part of el.children as HTMLCollectionOf<HTMLElement>) if (!part.inert) to = part.offsetHeight;
    // Already on its way there, it goes on.
    if (to !== goal.current || easing.current?.playState !== "running") {
      easing.current?.cancel();
      if (from && to && from !== to && !reduce)
        easing.current = el.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
    }
    goal.current = to;
    el.style.height = "";
  }, [words, reduce]);
  return (
    <p ref={box} id={id} className="relative grid grid-cols-[minmax(0,1fr)] text-[13px] leading-5 text-danger-text">
      <AnimatePresence initial={false}>
        {/* A number inside the words changes where it stands. */}
        <Words key={typeof words === "string" ? words.replace(/\d+/g, "#") : ""} reduce={reduce}>
          <CircleAlert size={16} strokeWidth={1.5} className="shrink-0" />
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

export function RadioGroup({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  description,
  error,
  validation = "none",
  size = "md",
  layout = "list",
  orientation = "vertical",
  name,
  required,
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
}: RadioGroupProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReduce();

  const invalid = Boolean(error) || validation === "error";
  const cards = layout === "cards";
  const md = size === "md";
  const enabled = options.flatMap((o, i) => (disabled || o.disabled ? [] : [i]));
  const checkedIndex = options.findIndex((o) => o.value === current);
  // roving tabindex: only the checked radio (or the first enabled one) is in the tab order
  const tabStop = enabled.includes(checkedIndex) ? checkedIndex : enabled[0];

  const select = (i: number) => {
    const next = options[i].value;
    if (value === undefined) setOwn(next);
    if (next !== current) onValueChange?.(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const at = enabled.indexOf(i);
    const n = enabled.length;
    const target =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? enabled[(at + 1) % n]
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? enabled[(at - 1 + n) % n]
          : e.key === "Home"
            ? enabled[0]
            : e.key === "End"
              ? enabled[n - 1]
              : undefined;
    if (e.key === "Enter") e.preventDefault(); // radios don't check on Enter
    if (target === undefined) return;
    e.preventDefault();
    items.current[target]?.focus();
    select(target);
  };

  const gap = cards ? (orientation === "horizontal" ? "gap-3" : "gap-2") : orientation === "horizontal" ? "gap-x-6 gap-y-3" : "gap-3";

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {(label || description) && (
        <div className="flex flex-col gap-0.5">
          {label && (
            <p id={`${id}-label`} className={`font-medium text-fg ${md ? "text-sm leading-5" : "text-[13px] leading-5"}`}>
              {label}
            </p>
          )}
          {description && (
            <p id={`${id}-description`} className="text-[13px] leading-5 text-fg-muted">
              {description}
            </p>
          )}
        </div>
      )}

      <div
        role="radiogroup"
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? `${id}-label` : undefined}
        aria-describedby={[description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
        aria-orientation={orientation}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-disabled={disabled || undefined}
        className={`flex ${orientation === "horizontal" ? "flex-row flex-wrap" : "flex-col"} ${gap}`}
      >
        {options.map((o, i) => {
          const on = i === checkedIndex;
          const off = disabled || o.disabled;
          // inside cards the message carries the error and the cards keep their look
          const red = invalid && !cards;
          return (
            <button
              key={o.value}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-labelledby={`${id}-${i}-label`}
              aria-describedby={[o.description && `${id}-${i}-description`, o.meta && `${id}-${i}-meta`].filter(Boolean).join(" ") || undefined}
              tabIndex={i === tabStop ? 0 : -1}
              disabled={off}
              onClick={() => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`group flex text-left transition-[background-color,box-shadow] duration-150 disabled:cursor-not-allowed ${
                cards
                  ? `items-center gap-3 rounded-[16px] ${md ? "p-4" : "p-3"} ${orientation === "horizontal" ? "min-w-0 flex-1" : "w-full"} ${
                      on ? "bg-select-soft shadow-[inset_0_0_0_1px_var(--select)]" : "bg-surface shadow-[inset_0_0_0_1px_var(--border)] enabled:hover:bg-subtle"
                    } ${FOCUS}`
                  : "relative before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] items-start gap-2 outline-none"
              }`}
            >
              {/* Turned off: the circle fades, the words stay readable. */}
              <span className="flex h-5 shrink-0 items-center transition-opacity duration-150 group-disabled:opacity-50">
                <span
                  aria-hidden
                  className={`grid aspect-square shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-150 ${md ? "size-[18px]" : "size-4"} ${
                    on
                      ? `${red ? "bg-danger" : "bg-select"}`
                      : `bg-surface ${red ? "shadow-[inset_0_0_0_1px_var(--danger)]" : "shadow-[inset_0_0_0_1px_var(--fg-subtle)]"} ${off ? "" : "group-hover:bg-subtle"}`
                  } ${
                    cards
                      ? ""
                      : `group-focus-visible:ring-2 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[var(--bg)] ${
                          red ? "group-focus-visible:ring-[var(--danger)]" : "group-focus-visible:ring-[var(--select)]"
                        }`
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {on && (
                      // An SVG circle stays perfectly round at any zoom (a 6 px box could round to an oval when scaled).
                      <motion.svg
                        key="dot"
                        viewBox="0 0 6 6"
                        className="size-1.5 overflow-visible text-white"
                        initial={reduce ? { opacity: 0 } : { scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { scale: 0 }}
                        transition={spring}
                      >
                        <circle cx="3" cy="3" r="3" fill="currentColor" />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </span>
              </span>

              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span id={`${id}-${i}-label`} className={`${off ? "text-fg-muted" : "text-fg"} ${cards ? "font-medium" : ""} ${md ? "text-sm leading-5" : "text-[13px] leading-5"}`}>
                  {o.label}
                </span>
                {o.description && (
                  <span id={`${id}-${i}-description`} className={`text-fg-muted ${md ? "text-[13px] leading-5" : "text-xs leading-4"}`}>
                    {o.description}
                  </span>
                )}
              </span>

              {o.meta && (
                <span id={`${id}-${i}-meta`} className={`shrink-0 font-medium tabular-nums ${off ? "text-fg-muted" : "text-fg"} ${md ? "text-sm leading-5" : "text-[13px] leading-5"}`}>
                  {o.meta}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="error"
            initial={{ gridTemplateRows: "0fr", opacity: 0 }}
            animate={{ gridTemplateRows: "1fr", opacity: 1 }}
            exit={{ gridTemplateRows: "0fr", opacity: 0 }}
            transition={reduce ? { duration: 0 } : glide}
            className="-mt-3 grid grid-cols-[minmax(0,1fr)] overflow-hidden"
          >
            <div className="min-h-0 self-start">
              <Message id={`${id}-error`} words={error} reduce={reduce} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {name && <input type="hidden" name={name} value={current ?? ""} />}
    </div>
  );
}
