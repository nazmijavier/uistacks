"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export type InputSize = "sm" | "md" | "lg" | "xl";
export type InputVariant = "outline" | "filled";
export type InputValidation = "none" | "error" | "success";

export interface InputProps extends Omit<ComponentProps<"input">, "size" | "prefix"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: InputValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: InputVariant;
  size?: InputSize;
  /** Icon at the start, sized for you (16 px up to md, 20 px from lg). */
  leadingIcon?: ReactNode;
  /** Muted text before the value, e.g. "$". */
  prefix?: ReactNode;
  /** Muted text after the value, e.g. "USD". */
  suffix?: ReactNode;
  /** Anything at the end: a shortcut key, a unit picker, a button. */
  trailing?: ReactNode;
  /** Show a clear button while the field has a value. */
  clearable?: boolean;
  onClear?: () => void;
  /** Called with the text on every change, and with "" on clear. */
  onValueChange?: (value: string) => void;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });

// The status icon steps with the leading icon: 16 px up to md, 20 px from lg. `gap` is the field's own, in px.
const SIZES: Record<InputSize, { field: string; gap: number; text: string; icon: string; status: number }> = {
  sm: { field: "h-8 gap-2 rounded-[12px] px-2.5", gap: 8, text: "text-[13px] pointer-coarse:text-[16px] leading-5", icon: "[&_svg]:size-4", status: 16 },
  md: { field: "h-9 gap-2 rounded-[14px] px-3", gap: 8, text: "text-sm pointer-coarse:text-[16px] leading-5", icon: "[&_svg]:size-4", status: 16 },
  lg: { field: "h-10 gap-2 rounded-[14px] px-3", gap: 8, text: "text-[15px] pointer-coarse:text-[16px] leading-[22px]", icon: "[&_svg]:size-5", status: 20 },
  xl: { field: "h-12 gap-2.5 rounded-[14px] px-3.5", gap: 10, text: "text-base leading-6", icon: "[&_svg]:size-5", status: 20 },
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

export function Input({
  label,
  hint,
  error,
  validation = "none",
  variant = "outline",
  size = "md",
  leadingIcon,
  prefix,
  suffix,
  trailing,
  clearable = false,
  onClear,
  onValueChange,
  className = "",
  id,
  ref,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  "aria-describedby": describedBy,
  ...rest
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-message`;
  const okId = `${inputId}-ok`;
  const inner = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inner.current as HTMLInputElement, []);
  const [own, setOwn] = useState(String(defaultValue ?? ""));
  const current = value !== undefined ? String(value) : own;
  const reduce = useReduce();

  const state: InputValidation = error ? "error" : validation;
  const message = error || hint;
  const s = SIZES[size];
  const interactive = !disabled && !readOnly;
  const showClear = clearable && interactive && current.length > 0;
  // What comes and goes at the end brings its own room along, so a suffix beside it glides instead of hopping.
  const room = (width: number, pointerEvents: "auto" | "none") => {
    const shut = { width: 0, marginLeft: -s.gap, opacity: 0, pointerEvents: "none" as const };
    return {
      initial: shut,
      animate: { ...comes(reduce), width, marginLeft: 0, pointerEvents, transition: reduce ? { duration: 0 } : { ...glide, opacity: comes(reduce).transition } },
      exit: { ...shut, transition: reduce ? { duration: 0 } : { ...glide, opacity: goes(reduce).transition } },
    };
  };

  const clear = () => {
    if (value === undefined) setOwn("");
    onValueChange?.("");
    onClear?.();
    inner.current?.focus({ preventScroll: true });
  };

  const filled = variant === "filled" && !readOnly;
  const fill = readOnly
    ? "bg-subtle"
    : filled
      ? `bg-muted focus-within:bg-surface ${disabled ? "" : "hover:not-focus-within:bg-track"}`
      : `bg-surface ${disabled ? "" : "hover:not-focus-within:bg-subtle"}`;
  // the 1 px edge: red in error, hidden on a filled field until it has focus
  const edge =
    state === "error" ? "shadow-[0_0_0_1px_var(--danger)]" : filled ? "focus-within:shadow-[var(--shadow-control)]" : "shadow-[var(--shadow-control)]";
  const ring = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-[var(--bg)] ${
    state === "error" ? "has-[input:focus-visible]:ring-[var(--danger)]" : "has-[input:focus-visible]:ring-[var(--select)]"
  }`;

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className={`mb-1.5 w-fit font-medium text-fg ${size === "sm" ? "text-[13px] leading-5" : "text-sm leading-5"}`}>
          {label}
        </label>
      )}

      <div
        className={`flex items-center transition-[background-color,box-shadow,opacity] duration-150 ${s.field} ${fill} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
        }`}
        onMouseDown={(e) => {
          // a click on the padding or an icon focuses the text
          if (e.target === e.currentTarget && !disabled) {
            e.preventDefault();
            inner.current?.focus({ preventScroll: true });
          }
        }}
      >
        {leadingIcon && <span className={`pointer-events-none flex shrink-0 text-fg-muted ${s.icon}`}>{leadingIcon}</span>}
        {prefix && <span className={`pointer-events-none shrink-0 text-fg-subtle ${s.text}`}>{prefix}</span>}

        <input
          ref={inner}
          id={inputId}
          value={current}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={state === "error" || undefined}
          aria-describedby={[describedBy, message ? msgId : undefined, state === "success" ? okId : undefined].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            if (value === undefined) setOwn(e.target.value);
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={`h-full w-full min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle pointer-coarse:max-[340px]:placeholder:text-[14px] disabled:cursor-not-allowed ${s.text}`}
          // No spell-check squiggle under addresses (a spellCheck prop still wins).
          spellCheck={rest.type === "email" || rest.type === "url" ? false : undefined}
          {...rest}
        />

        {suffix && <span className={`pointer-events-none shrink-0 text-fg-subtle ${s.text}`}>{suffix}</span>}

        <AnimatePresence initial={false}>
          {showClear && (
            <motion.span key="clear" {...room(24, "auto")} className="flex shrink-0 justify-end">
              <button
                type="button"
                aria-label="Clear"
                onClick={clear}
                className="grid size-6 shrink-0 place-items-center rounded-full text-fg-subtle transition-colors hover:bg-muted hover:text-fg outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </motion.span>
          )}
          {state !== "none" && (
            <motion.span key="state" aria-hidden {...room(s.status, "none")} className="grid shrink-0 justify-end [&>*]:col-start-1 [&>*]:row-start-1">
              <AnimatePresence initial={false}>
                <motion.span key={state} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)} className={`flex ${state === "error" ? "text-danger" : "text-success"}`}>
                  {state === "error" ? <CircleAlert size={s.status} strokeWidth={1.5} /> : <CircleCheck size={s.status} strokeWidth={1.5} />}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          )}
        </AnimatePresence>

        {trailing && <span className="flex shrink-0 items-center">{trailing}</span>}
      </div>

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
              <Message id={msgId} words={message} danger={state === "error"} reduce={reduce} className={size === "sm" ? "text-xs leading-4" : "text-[13px] leading-5"} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The success icon is decorative, so the state is also given in words. */}
      {state === "success" && (
        <span id={okId} className="sr-only">
          Valid
        </span>
      )}
      {/* Announces an error when it appears (the visible message may already be mounted as a hint). */}
      <span className="sr-only" role="status" aria-live="polite">
        {state === "error" ? error : null}
      </span>
    </div>
  );
}
