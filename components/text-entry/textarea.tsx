"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export type TextareaSize = "md" | "lg";
export type TextareaVariant = "outline" | "filled";
export type TextareaValidation = "none" | "error" | "success";

export interface TextareaProps extends Omit<ComponentProps<"textarea">, "size"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: TextareaValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: TextareaVariant;
  size?: TextareaSize;
  /** Grow with the text from `minRows` up to `maxRows`, then scroll. Default true. */
  autoGrow?: boolean;
  /** Visible lines when empty. Default 3 (md) or 4 (lg). */
  minRows?: number;
  maxRows?: number;
  /** Show "used/limit" in the corner when `maxLength` is set. Default true. */
  counter?: boolean;
  /** Buttons on the left of the footer, e.g. bold, italic, list, link. */
  toolbar?: ReactNode;
  /** Called with the text on every change. */
  onValueChange?: (value: string) => void;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });

const SIZES: Record<TextareaSize, { box: string; text: string; count: string; rows: number }> = {
  md: { box: "p-1", text: "text-sm pointer-coarse:text-[16px] leading-5", count: "text-xs leading-4", rows: 3 },
  lg: { box: "p-1.5", text: "text-[15px] pointer-coarse:text-[16px] leading-[22px]", count: "text-[13px] leading-5", rows: 4 },
};

/** One wording of the message. A leaving one no longer counts for the height, for a click or for a screen reader. */
function Words({ reduce, className, children }: { reduce: boolean; className: string; children: ReactNode }) {
  const here = useIsPresent();
  return (
    <motion.span
      inert={!here}
      initial={{ opacity: 0 }}
      animate={comes(reduce)}
      exit={goes(reduce)}
      className={`min-w-0 self-start [&[inert]]:absolute [&[inert]]:inset-x-0 ${className}`}
    >
      {children}
    </motion.span>
  );
}

/** The words under the field. A new wording takes the place of the old one, and the height eases from one to the other. */
function Message({ id, words, danger, reduce, className }: { id: string; words: ReactNode; danger: boolean; reduce: boolean; className: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  const tall = useRef(0);
  const easing = useRef<Animation>(null);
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
    easing.current?.cancel();
    if (from && to && from !== to && !reduce)
      easing.current = el.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" });
    el.style.height = "";
  }, [turn, reduce]);
  return (
    <p ref={box} id={id} className={`relative mt-1.5 grid grid-cols-[minmax(0,1fr)] ${className}`}>
      <AnimatePresence initial={false}>
        <Words key={turn} reduce={reduce} className={danger ? "text-danger-text" : "text-fg-muted"}>
          {words}
        </Words>
      </AnimatePresence>
    </p>
  );
}

export function Textarea({
  label,
  hint,
  error,
  validation = "none",
  variant = "outline",
  size = "md",
  autoGrow = true,
  minRows,
  maxRows = 8,
  counter = true,
  toolbar,
  onValueChange,
  className = "",
  id,
  ref,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  maxLength,
  "aria-describedby": describedBy,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const msgId = `${fieldId}-message`;
  const countId = `${fieldId}-count`;
  const inner = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => inner.current as HTMLTextAreaElement, []);
  const [own, setOwn] = useState(String(defaultValue ?? ""));
  const current = value !== undefined ? String(value) : own;
  const reduce = useReduce();

  const s = SIZES[size];
  const rows = minRows ?? s.rows;
  const state: TextareaValidation = error ? "error" : validation;
  const message = error || hint;
  const showCount = counter && maxLength !== undefined;
  const footer = Boolean(toolbar) || showCount || state !== "none";
  const lines = (n: number) => `calc(${n}lh + ${footer ? 12 : 16}px)`;

  // grow with the text, then scroll past maxRows
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || !autoGrow) return;
    let wide = el.clientWidth;
    const fit = () => {
      el.style.height = "auto";
      const cs = getComputedStyle(el);
      const max = parseFloat(cs.lineHeight) * maxRows + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      el.style.height = `${Math.min(el.scrollHeight, max)}px`;
      el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
    };
    fit();
    // Another width wraps the text anew: a phone that is turned, or a dialog that was closed (0 px wide) and opens.
    const look = new ResizeObserver(() => {
      if (el.clientWidth === wide) return;
      wide = el.clientWidth;
      if (wide) fit();
    });
    look.observe(el);
    return () => look.disconnect();
  }, [current, autoGrow, maxRows, rows]);

  const filled = variant === "filled" && !readOnly;
  const fill = readOnly
    ? "bg-subtle"
    : filled
      ? `bg-muted focus-within:bg-surface ${disabled ? "" : "hover:not-focus-within:bg-track"}`
      : `bg-surface ${disabled ? "" : "hover:not-focus-within:bg-subtle"}`;
  const edge =
    state === "error" ? "shadow-[0_0_0_1px_var(--danger)]" : filled ? "focus-within:shadow-[var(--shadow-control)]" : "shadow-[var(--shadow-control)]";
  const ring = `has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-offset-2 has-[textarea:focus-visible]:ring-offset-[var(--bg)] ${
    state === "error" ? "has-[textarea:focus-visible]:ring-[var(--danger)]" : "has-[textarea:focus-visible]:ring-[var(--select)]"
  }`;
  // A share of a grid row, not a measured height, so the page holds still when this closes above what is being read.
  // The overflow is only clipped while it moves, so a focus ring in the footer stays whole.
  const fold = {
    initial: { gridTemplateRows: "0fr", opacity: 0, overflow: "hidden" },
    animate: { gridTemplateRows: "1fr", opacity: 1, transitionEnd: { overflow: "visible" } },
    exit: { gridTemplateRows: "0fr", opacity: 0, overflow: "hidden" },
    transition: reduce ? { duration: 0 } : glide,
  };

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 w-fit text-sm font-medium leading-5 text-fg">
          {label}
        </label>
      )}

      <div
        className={`flex flex-col rounded-[14px] transition-[background-color,box-shadow,opacity] duration-150 ${s.box} ${fill} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
        }`}
        onMouseDown={(e) => {
          // a click on the padding or the footer focuses the text
          if (e.target === e.currentTarget && !disabled) {
            e.preventDefault();
            inner.current?.focus({ preventScroll: true });
          }
        }}
      >
        <textarea
          ref={inner}
          id={fieldId}
          rows={rows}
          value={current}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-invalid={state === "error" || undefined}
          aria-describedby={[describedBy, message ? msgId : undefined, showCount ? countId : undefined].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            if (value === undefined) setOwn(e.target.value);
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={`block w-full resize-none bg-transparent px-2 pt-2 text-fg outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed ${
            footer ? "pb-1" : "pb-2"
          } ${autoGrow ? "max-h-(--most) min-h-(--least) [field-sizing:content]" : ""} ${s.text}`}
          {...rest}
          // As tall as its text from the first picture on, before the script has measured it.
          style={autoGrow ? ({ "--least": lines(Math.min(rows, maxRows)), "--most": lines(maxRows), ...rest.style } as CSSProperties) : rest.style}
        />

        <AnimatePresence initial={false}>
          {footer && (
            <motion.div key="footer" {...fold} className="pointer-events-none grid shrink-0 grid-cols-[minmax(0,1fr)]">
              <div className="min-h-0 self-start">
                <div className="flex h-8 items-center gap-2">
                  {toolbar && <div className="pointer-events-auto flex items-center gap-0.5">{toolbar}</div>}
                  <div className={`ml-auto flex items-center gap-1 pr-2 tabular-nums ${s.count} ${state === "error" ? "text-danger-text" : "text-fg-subtle"}`}>
                    <span aria-hidden className="grid [&>*]:col-start-1 [&>*]:row-start-1">
                      <AnimatePresence initial={false}>
                        {state !== "none" && (
                          <motion.span key={state} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)} className={`flex ${state === "error" ? "text-danger" : "text-success"}`}>
                            {state === "error" ? <CircleAlert size={16} strokeWidth={1.5} /> : <CircleCheck size={16} strokeWidth={1.5} />}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                    {showCount && (
                      // Amber in the last 10% before the limit, red at it.
                      <span id={countId} className={current.length >= maxLength ? "text-danger-text" : current.length >= maxLength * 0.9 ? "text-warning-text" : undefined}>
                        {current.length}/{maxLength}
                        <span className="sr-only"> characters used</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div key="message" {...fold} className="grid grid-cols-[minmax(0,1fr)]">
            <div className="min-h-0 self-start">
              <Message id={msgId} words={message} danger={state === "error"} reduce={reduce} className="text-[13px] leading-5" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The counter is read with the field; only reaching the limit is announced, never each keystroke. */}
      {showCount && (
        <span className="sr-only" role="status" aria-live="polite">
          {current.length >= maxLength ? "Character limit reached" : ""}
        </span>
      )}
    </div>
  );
}
