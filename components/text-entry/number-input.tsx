"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { Minus, Plus } from "lucide-react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export type NumberInputSize = "sm" | "md";
/** split: − value +, with the value centred. end: the value on the left and both steppers on the right. */
export type NumberInputVariant = "split" | "end";

export interface NumberInputProps {
  value?: number;
  defaultValue?: number;
  /** Called with the clamped, rounded number: on each step, and when typing is committed (Enter or blur). */
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  /** One press of a stepper or an arrow key. Shift, Page Up and Page Down move ten steps. */
  step?: number;
  /** Text after the number, e.g. "seats", "%" or "kg". */
  unit?: ReactNode;
  /** Text before the number, e.g. "$". */
  prefix?: ReactNode;
  /** How the number reads when not being typed. Defaults to en-US grouping (1,250) with the step's decimals. */
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  variant?: NumberInputVariant;
  size?: NumberInputSize;
  label?: ReactNode;
  /** Helper text under the field. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field; turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** Adds a hidden input so the number posts with a form. */
  name?: string;
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  className?: string;
}

const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

const SIZES: Record<NumberInputSize, { box: string; btn: string; icon: number; text: string; pad: string }> = {
  sm: { box: "h-8 p-1 rounded-full", btn: "size-6", icon: 16, text: "text-[13px] pointer-coarse:text-[16px] leading-5", pad: "px-2" },
  md: { box: "h-10 p-1 rounded-full", btn: "size-8", icon: 20, text: "text-[15px] pointer-coarse:text-[16px] leading-[22px]", pad: "px-2.5" },
};

// A one-character prefix or a %, ° unit sits tight against the number ($1,250, 80%); words get a space.
const symbol = (n: ReactNode) => typeof n === "string" && (n.length === 1 || /^[%°]/.test(n));

const decimalsOf = (n: number) => {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.includes(".") ? s.split(".")[1].length : 0;
};

/** One wording of the message. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, danger, children }: { reduce: boolean; danger: boolean; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span
      inert={!here}
      initial={{ opacity: 0 }}
      animate={comes(reduce)}
      exit={goes(reduce)}
      className={`min-w-0 self-start [&[inert]]:absolute [&[inert]]:inset-x-0 ${danger ? "text-danger-text" : "text-fg-muted"}`}
    >
      {children}
    </motion.span>
  );
}

/** The words under the field. A new wording takes the place of the old one, and the height eases from one to the other. */
function Message({ id, words, danger, reduce }: { id: string; words: ReactNode; danger: boolean; reduce: boolean }) {
  const box = useRef<HTMLParagraphElement>(null);
  const tall = useRef(0);
  const easing = useRef<Animation>(null);
  const goal = useRef(0);
  // A number inside the words changes where it stands.
  const turn = `${danger}${typeof words === "string" ? words.replace(/\d+/g, "#") : ""}`;
  useLayoutEffect(() => {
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
    <p ref={box} id={id} className="relative mt-1.5 grid grid-cols-[minmax(0,1fr)] text-[13px] leading-5">
      <AnimatePresence initial={false}>
        <Words key={turn} reduce={reduce} danger={danger}>
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

export function NumberInput({
  value,
  defaultValue,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  unit,
  prefix,
  formatOptions,
  locale = "en-US",
  variant = "split",
  size = "md",
  label,
  hint,
  error,
  disabled = false,
  name,
  id,
  "aria-label": ariaLabel,
  className = "",
}: NumberInputProps) {
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const msgId = `${uid}-message`;
  const reduce = useReduce();
  const s = SIZES[size];
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const decimals = decimalsOf(step);
  const round = (n: number) => Number(n.toFixed(Math.min(20, decimals)));

  const [own, setOwn] = useState(() => clamp(defaultValue ?? (Number.isFinite(min) ? Math.max(0, min) : 0)));
  const current = clamp(value ?? own);
  // The text being typed; null while the field shows the formatted number.
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const arrives = useRef(false);
  const nudge = useAnimationControls();

  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: Math.max(decimals, 0), minimumFractionDigits: 0, ...formatOptions });
  const text = fmt.format(current);
  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  const group = parts.find((p) => p.type === "group")?.value ?? ",";
  const point = parts.find((p) => p.type === "decimal")?.value ?? ".";

  // The latest value for the press-and-hold repeat, which runs outside React renders.
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  });
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stopHold = () => {
    clearTimeout(hold.current.t);
    clearInterval(hold.current.i);
    hold.current = {};
  };
  useEffect(() => stopHold, []);

  /** A small sideways nudge when a value hits the limit. */
  const bump = () => {
    if (!reduce) nudge.start({ x: [0, -3, 3, -1.5, 0], transition: { duration: 0.32 } });
  };

  const set = (n: number) => {
    const next = round(clamp(n));
    if (next !== n && next === latest.current) bump();
    if (next === latest.current) return false;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
    return true;
  };

  const parse = (t: string) => {
    // Some locales (sv-SE, nb-NO) write the minus as U+2212, which is what the field shows before it is edited.
    const clean = t.split(group).join("").replace(point, ".").replace(/\u2212/g, "-").replace(/[^\d.-]/g, "");
    if (!clean || clean === "-" || clean === ".") return null;
    const n = Number(clean);
    return Number.isFinite(n) ? n : null;
  };

  /** Typed text becomes the value (clamped and rounded); empty or junk puts the old value back. */
  const commit = () => {
    if (draft === null) return latest.current;
    const n = parse(draft);
    setDraft(null);
    if (n === null) return latest.current;
    set(n);
    if (round(clamp(n)) !== n) bump();
    return latest.current;
  };

  const stepBy = (count: number) => {
    const base = commit();
    return set(base + count * step);
  };

  // A mouse steps as it goes down. A finger may only start to scroll here, so its step waits for the end of the tap.
  const how = useRef<"mouse" | "tap" | "held">("mouse");
  /** One step, then repeat while the pointer stays down. */
  const press = (d: 1 | -1, shift: boolean) => {
    if (disabled) return;
    const count = d * (shift ? 10 : 1);
    if (how.current === "mouse") stepBy(count);
    stopHold();
    hold.current.t = setTimeout(() => {
      if (how.current === "tap") {
        how.current = "held";
        stepBy(count);
      }
      hold.current.i = setInterval(() => {
        if (!set(latest.current + count * step)) stopHold();
      }, 70);
    }, 420);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    const big = e.shiftKey ? 10 : 1;
    if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      stepBy((k === "ArrowUp" ? 1 : -1) * big);
    } else if (k === "PageUp" || k === "PageDown") {
      e.preventDefault();
      stepBy(k === "PageUp" ? 10 : -10);
    } else if ((k === "Home" && Number.isFinite(min)) || (k === "End" && Number.isFinite(max))) {
      e.preventDefault();
      setDraft(null);
      set(k === "Home" ? min : max);
    } else if (k === "Enter") {
      commit();
    } else if (k === "Escape" && draft !== null) {
      e.preventDefault();
      setDraft(null);
    }
  };

  const invalid = Boolean(error);
  const message = error || hint;
  const atMin = current <= min;
  const atMax = current >= max;
  const shown = draft ?? text;
  const tap = reduce || disabled ? undefined : { scale: 0.9 };
  // With two number fields on a page, "Increase" alone doesn't say which one.
  const what = typeof label === "string" ? label : ariaLabel;
  const btn = `grid ${s.btn} shrink-0 touch-manipulation place-items-center rounded-full bg-surface text-fg shadow-[var(--shadow-btn-secondary)] dark:bg-raised relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_18%,transparent)] dark:after:opacity-100 transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${ring}`;
  const edge = invalid ? "shadow-[0_0_0_1px_var(--danger)]" : "shadow-[var(--shadow-control)]";
  const focus = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-[var(--bg)] ${
    invalid ? "has-[input:focus-visible]:ring-[var(--danger)]" : "has-[input:focus-visible]:ring-[var(--select)]"
  }`;

  const stepper = (d: 1 | -1) => (
    <motion.button
      type="button"
      tabIndex={-1}
      aria-label={`${d > 0 ? "Increase" : "Decrease"}${what ? ` ${what}` : ""}`}
      disabled={disabled || (d > 0 ? atMax : atMin)}
      whileTap={tap}
      onPointerDown={(e) => {
        how.current = e.pointerType === "mouse" ? "mouse" : "tap";
        if (how.current === "tap") press(d, false);
      }}
      onMouseDown={(e) => {
        // keeps focus (and the caret) in the field, also when this step reaches the limit and the button rests
        e.preventDefault();
        if (e.button === 0 && how.current === "mouse") press(d, e.shiftKey);
      }}
      onClick={(e) => {
        // a tap, or a keyboard or assistive click; the mouse has stepped already
        if (e.detail === 0 || how.current === "tap") stepBy(d);
      }}
      className={btn}
    >
      {d > 0 ? <Plus size={s.icon} strokeWidth={1.5} /> : <Minus size={s.icon} strokeWidth={1.5} />}
    </motion.button>
  );

  // The visible number sits in a span that sizes the box; the real input lies on top with clear text,
  // so the caret and selection line up while the number changes in place.
  const field = (
    <motion.span animate={nudge} className={`flex min-w-0 items-center ${variant === "split" ? "flex-1 justify-center" : "flex-1"} ${s.pad}`}>
      {prefix && <span className={`pointer-events-none shrink-0 text-fg-muted ${symbol(prefix) ? "mr-px" : "mr-1"} ${s.text}`}>{prefix}</span>}
      <span className={`relative inline-grid min-w-[1ch] max-w-full shrink-0 font-medium tabular-nums text-fg ${s.text}`}>
        <span aria-hidden className="truncate whitespace-pre">
          {draft === null ? text : shown || " "}
        </span>
        <input
          ref={input}
          id={inputId}
          type="text"
          inputMode={decimals > 0 || min < 0 ? "decimal" : "numeric"}
          autoComplete="off"
          spellCheck={false}
          role="spinbutton"
          aria-valuenow={current}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={typeof unit === "string" ? `${text} ${unit}` : text}
          aria-label={label ? undefined : ariaLabel}
          aria-invalid={invalid || undefined}
          aria-describedby={message ? msgId : undefined}
          disabled={disabled}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
          onPointerDown={(e) => (arrives.current = document.activeElement !== e.currentTarget)}
          onFocus={(e) => e.target.select()}
          // The press that brings the focus picks the whole number. Safari would drop that again when the press ends.
          onMouseUp={(e) => arrives.current && e.preventDefault()}
          className={`absolute inset-y-0 left-0 w-[calc(100%+2px)] bg-transparent p-0 text-transparent caret-[var(--fg)] outline-none selection:bg-select/20 disabled:cursor-not-allowed ${
            variant === "split" ? "text-center" : ""
          }`}
        />
      </span>
      {unit && <span className={`pointer-events-none shrink-0 truncate text-fg-muted ${symbol(unit) ? "ml-px" : "ml-1"} ${s.text}`}>{unit}</span>}
    </motion.span>
  );

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 w-fit text-sm font-medium leading-5 text-fg">
          {label}
        </label>
      )}
      <div
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onMouseDown={(e) => {
          // a press on the padding focuses the number
          if (disabled || e.target === input.current) return;
          if (!(e.target as HTMLElement).closest("button")) {
            e.preventDefault();
            input.current?.focus();
          }
        }}
        className={`flex w-full items-center gap-1 bg-surface transition-[background-color,box-shadow,opacity] duration-150 ${s.box} ${edge} ${focus} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text hover:not-focus-within:bg-subtle"
        }`}
      >
        {variant === "split" ? (
          <>
            {stepper(-1)}
            {field}
            {stepper(1)}
          </>
        ) : (
          <>
            {field}
            {stepper(-1)}
            {stepper(1)}
          </>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} />}
      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            // A share of a grid row, not a measured height, so the page holds still when this closes above what is being read.
            initial={{ gridTemplateRows: "0fr", opacity: 0 }}
            animate={{ gridTemplateRows: "1fr", opacity: 1 }}
            exit={{ gridTemplateRows: "0fr", opacity: 0 }}
            transition={reduce ? { duration: 0 } : glide}
            className="grid grid-cols-[minmax(0,1fr)] overflow-hidden"
          >
            <div className="min-h-0 self-start">
              <Message id={msgId} words={message} danger={invalid} reduce={reduce} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
