"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimate, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export type OtpInputMode = "numeric" | "alphanumeric";

export interface OtpInputProps {
  /** Number of cells. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once every cell is filled, with the full code. */
  onComplete?: (code: string) => void;
  /** Numeric takes digits only; alphanumeric takes letters and digits (upper-cased). */
  mode?: OtpInputMode;
  /** Split the cells into two halves with a short dash, e.g. 3 · 3. */
  split?: boolean;
  /** Show dots instead of the characters. */
  mask?: boolean;
  label?: ReactNode;
  /** Helper text under the cells. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the cells. Setting it turns the cells red and shakes them once. */
  error?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Form field name; a hidden input carries the joined code. */
  name?: string;
  "aria-label"?: string;
  className?: string;
}

const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });

/** One wording of the message. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, danger, children }: { reduce: boolean; danger: boolean; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span
      inert={!here}
      // A new error mounts fresh as an alert, so a screen reader says it right away.
      role={danger ? "alert" : undefined}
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
    <p ref={box} id={id} className="relative mt-2 grid grid-cols-[minmax(0,1fr)] text-[13px] leading-5">
      <AnimatePresence initial={false}>
        <Words key={turn} reduce={reduce} danger={danger}>
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

export function OtpInput({
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  mode = "numeric",
  split = false,
  mask = false,
  label,
  hint,
  error,
  disabled = false,
  autoFocus = false,
  name,
  "aria-label": ariaLabel = "Verification code",
  className = "",
}: OtpInputProps) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const msgId = `${uid}-message`;
  const reduce = !!useReduce();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const cells = useRef<(HTMLInputElement | null)[]>([]);
  const arrives = useRef(false);
  const [own, setOwn] = useState(defaultValue);
  const code = (value ?? own).slice(0, length);
  const [focused, setFocused] = useState(-1);
  // The code as last written, for focus handlers that run before React re-renders.
  const latest = useRef(code);
  useEffect(() => {
    latest.current = code;
  });

  const invalid = Boolean(error);
  const message = error || hint;

  // Shake once each time the field turns invalid.
  useEffect(() => {
    if (!invalid || reduce || !scope.current) return;
    animate(scope.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.42, ease: "easeOut" });
  }, [invalid, reduce, animate, scope]);

  const clean = (s: string) => (mode === "numeric" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase());

  const focusCell = (i: number) => {
    const el = cells.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  const commit = (next: string) => {
    const v = next.slice(0, length);
    latest.current = v;
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
    if (v.length === length && !v.includes(" ")) onComplete?.(v);
  };

  /** Writes text starting at cell i (typing or a paste) and moves focus after it. */
  const writeAt = (i: number, text: string) => {
    const chars = clean(text);
    if (!chars) return;
    const code = latest.current;
    const arr = code.padEnd(length, " ").split("");
    let at = Math.min(i, code.length); // never leave holes before the first empty cell
    for (const c of chars) {
      if (at >= length) break;
      arr[at++] = c;
    }
    commit(arr.join("").trimEnd());
    focusCell(at);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    const code = latest.current;
    if (k === "Backspace") {
      e.preventDefault();
      // delete this cell, or the one before if this one is empty
      const at = code[i] && code[i] !== " " ? i : i - 1;
      if (at < 0) return;
      const arr = code.split("");
      arr.splice(at, 1);
      commit(arr.join(""));
      focusCell(at);
    } else if (k === "Delete") {
      e.preventDefault();
      const arr = code.split("");
      arr.splice(i, 1);
      commit(arr.join(""));
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      focusCell(i - 1);
    } else if (k === "ArrowRight") {
      e.preventDefault();
      focusCell(Math.min(i + 1, code.length));
    } else if (k === "Home") {
      e.preventDefault();
      focusCell(0);
    } else if (k === "End") {
      e.preventDefault();
      focusCell(Math.min(code.length, length - 1));
    } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && clean(k) && clean(k) === code[i]) {
      // Typing the character a cell already holds changes nothing, so no change event would move focus on.
      e.preventDefault();
      // Held down, it would send a full code again and again.
      if (!e.repeat) writeAt(i, k);
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text");
    // a full code always fills from the first cell
    writeAt(clean(text).length >= length ? 0 : i, text);
  };

  const half = Math.ceil(length / 2);
  // A digit lands in place with a quick fade, never a slide. (A slow fade from a tiny scale left a pale
  // "ghost" digit visible in still frames and on background tabs.)
  const pop = { opacity: 0 };
  const land = { opacity: { duration: 0.12, ease: "easeOut" } } as const;

  return (
    <div className={`flex w-fit max-w-full flex-col ${className}`}>
      {label && (
        <span id={labelId} className="mb-1.5 w-fit text-sm font-medium leading-5 text-fg">
          {label}
        </span>
      )}

      <div
        ref={scope}
        role="group"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={message ? msgId : undefined}
        className="flex items-center gap-2"
      >
        {Array.from({ length }, (_, i) => {
          const ch = code[i] && code[i] !== " " ? code[i] : "";
          const active = focused === i;
          const edge = invalid ? "shadow-[0_0_0_1px_var(--danger)]" : "shadow-[var(--shadow-control)]";
          const ring = active
            ? `ring-2 ring-offset-2 ring-offset-[var(--bg)] ${invalid ? "ring-[var(--danger)]" : "ring-[var(--select)]"}`
            : "";
          return (
            <div key={i} className="contents">
              {split && i === half && <span aria-hidden className="h-0.5 w-2.5 shrink-0 rounded-full bg-fg-subtle" />}
              {/* On a short line the cells give up width together, so the last one is never cut off. */}
              <div
                className={`relative h-12 w-10 rounded-[14px] bg-surface transition-[background-color,box-shadow,opacity] duration-150 sm:w-11 ${edge} ${ring} ${
                  disabled ? "cursor-not-allowed opacity-50" : active ? "" : "hover:bg-subtle"
                }`}
              >
                <input
                  ref={(el) => {
                    cells.current[i] = el;
                  }}
                  type="text"
                  inputMode={mode === "numeric" ? "numeric" : "text"}
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  autoCapitalize="characters"
                  spellCheck={false}
                  autoFocus={autoFocus && i === 0}
                  disabled={disabled}
                  aria-label={`Character ${i + 1} of ${length}`}
                  aria-invalid={invalid || undefined}
                  maxLength={length}
                  value={ch}
                  onPointerDown={(e) => (arrives.current = document.activeElement !== e.currentTarget)}
                  onFocus={(e) => {
                    // jump to the first empty cell instead of leaving a hole
                    if (i > latest.current.length) return focusCell(latest.current.length);
                    setFocused(i);
                    e.target.select();
                  }}
                  // The press that brings the focus picks the whole character. Safari would drop that again when the press ends.
                  onMouseUp={(e) => arrives.current && e.preventDefault()}
                  onBlur={() => setFocused(-1)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  onPaste={(e) => onPaste(i, e)}
                  onChange={(e) => {
                    // the new character is whatever differs from the old one; autofill can bring the whole code
                    const raw = e.target.value;
                    const typed = raw.length > 1 && raw.length < length && raw.startsWith(ch) ? raw.slice(ch.length) : raw;
                    if (clean(typed).length >= length) return writeAt(0, typed);
                    writeAt(i, typed);
                  }}
                  className="absolute inset-0 size-full rounded-[14px] bg-transparent text-center text-[20px] font-medium leading-7 text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
                />
                <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
                  <AnimatePresence initial={false} mode="popLayout">
                    {ch ? (
                      <motion.span
                        key={`c-${ch}`}
                        initial={pop}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.08 } }}
                        transition={land}
                        className={`text-[20px] font-medium leading-7 tabular-nums ${invalid ? "text-danger-text" : "text-fg"}`}
                      >
                        {mask ? <span className="block size-2.5 rounded-full bg-current" /> : ch}
                      </motion.span>
                    ) : active ? (
                      <motion.span
                        key="caret"
                        className="block h-6 w-px rounded-full bg-fg"
                        initial={{ opacity: 0 }}
                        animate={reduce ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
                        transition={reduce ? { duration: 0 } : { duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
                      />
                    ) : null}
                  </AnimatePresence>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {name && <input type="hidden" name={name} value={code.replace(/ /g, "")} />}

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
