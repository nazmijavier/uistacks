"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useReducedMotion, useReducedMotionConfig, useSpring, useTransform } from "motion/react";
import { ChevronDown, CircleAlert, Copy, Check, RotateCw } from "lucide-react";

export type GenerationStatus = "queued" | "generating" | "done" | "failed" | "canceled";

export interface GenerationProgressProps {
  /** What is being made, e.g. "Writing release notes". */
  title: string;
  /** The title once it is done, e.g. "Release notes ready". Defaults to `title`. */
  doneTitle?: string;
  status: GenerationStatus;
  /** The stages on the rail. Default: Understanding, Drafting, Refining, Finishing. */
  stages?: string[];
  /** Index of the stage that is running now. */
  stage?: number;
  /** 0 to 1. The bar eases to it. */
  progress?: number;
  /** The output so far. The last lines show live under the bar; new words fade in. */
  output?: string;
  /** Tokens written so far; the count rolls. */
  tokens?: number;
  /** Seconds left, shown as "about 12s left". */
  eta?: number;
  /** Seconds since it started. Leave it out and the component keeps its own clock while generating. */
  elapsed?: number;
  /** Jobs ahead of this one while queued. */
  queuePosition?: number;
  /** Why it failed, shown with Retry. */
  error?: string;
  /** Whether the done summary shows the full output. */
  outputOpen?: boolean;
  defaultOutputOpen?: boolean;
  onOutputOpenChange?: (open: boolean) => void;
  onCancel?: () => void;
  /** Retry after a failure, or Start again after a cancel. */
  onRetry?: () => void;
  /** Replace the built-in clipboard copy of the output. */
  onCopy?: (output: string) => void;
  className?: string;
}

const DEFAULT_STAGES = ["Understanding", "Drafting", "Refining", "Finishing"];
const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
const bouncy = { type: "spring", stiffness: 600, damping: 24 } as const;
const ease = [0.22, 1, 0.36, 1] as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]";
const btn = `relative isolate inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-[14px] font-medium transition-[color,background-color,box-shadow,scale] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity ${ring}`;
const secondary = `${btn} px-3.5 bg-surface text-fg shadow-[var(--shadow-btn-secondary)] dark:bg-raised after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_18%,transparent)] dark:after:opacity-100 before:bg-fg active:before:opacity-[0.08]`;
const primary = `${btn} px-3.5 bg-[image:var(--grad-primary)] text-[var(--inverse-fg)] shadow-[var(--shadow-btn-primary)] before:bg-[var(--inverse-fg)] active:before:opacity-[0.14]`;
const iconBtn = `${btn} w-9 bg-surface text-fg shadow-[var(--shadow-btn-secondary)] dark:bg-raised after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_18%,transparent)] dark:after:opacity-100 before:bg-fg active:before:opacity-[0.08]`;
const violetText = "text-[#5847c9] dark:text-[#b9afff]";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/**
 * Buttons that stand in for each other, such as Cancel and Start again. When the one with the keyboard focus goes, by a
 * press or because the work is done, the one in its place takes the focus. A mouse press moves nothing.
 */
function useSeat() {
  const seats = useRef(new Set<HTMLElement>());
  const left = useRef(-500);
  // The button the keyboard is on. One that leaves may turn inert first (Motion 15), and then the focus is gone before it is.
  const on = useRef<HTMLElement | null>(null);
  return useCallback((el: HTMLElement | null) => {
    if (!el) return;
    seats.current.add(el);
    // Enter, still held from the press before, doesn't press this one too, nor does the second half of a double press.
    el.addEventListener("keydown", (e) => (e.repeat || performance.now() - left.current < 500) && /^(Enter| )$/.test(e.key) && e.preventDefault());
    el.addEventListener("focus", () => void (on.current = el.matches(":focus-visible") ? el : null));
    el.addEventListener("keydown", () => void (on.current = el));
    el.addEventListener("blur", () => void (on.current = el.closest("[inert]") ? on.current : null));
    return () => {
      seats.current.delete(el);
      if (on.current !== el) return;
      on.current = null;
      left.current = performance.now();
      setTimeout(() => document.activeElement === document.body && [...seats.current].findLast((x) => !x.matches(":disabled"))?.focus({ preventScroll: true }), 200);
    };
  }, []);
}

/** The card's own timing, for what makes room and what glides. */
const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
/** Two things that take turns: the old one is gone before the new one can be read, and it takes no press on its way out. */
const comes = (reduce: boolean) => ({ opacity: 1, pointerEvents: "inherit" as const, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, pointerEvents: "none" as const, transition: { duration: reduce ? 0 : 0.1 } });
/** A swapped header button; the next one waits for it (no two buttons on top of each other). */
const swap = (reduce: boolean) => ({
  initial: { opacity: 0, scale: reduce ? 1 : 0.9 },
  animate: { opacity: 1, scale: 1, pointerEvents: "inherit" as const, transition: reduce ? { duration: 0 } : spring },
  exit: { ...goes(reduce), scale: reduce ? 1 : 0.9 },
});

/** Eases a box to the height of what is in it now, so what arrives moves the rest of the card along instead of pushing it away at once. */
function Grow({ reduce, children }: { reduce: boolean; children: ReactNode }) {
  const inside = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const el = inside.current;
    if (!el) return;
    // A width of 0 only means that the card is hidden, so the last height stays.
    const look = new ResizeObserver(([e]) => e.contentRect.width && setHeight(e.contentRect.height));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  return (
    // The room around it is for the shadows and focus rings of the buttons inside.
    <div className="min-w-0 transition-[height] [clip-path:inset(-4px_-8px_-14px)]" style={{ height, transitionDuration: `${reduce ? 0 : glide.duration}s`, transitionTimingFunction: `cubic-bezier(${glide.ease})` }}>
      <div ref={inside} className="flow-root">
        {children}
      </div>
    </div>
  );
}

/** The words of a button take turns, and it eases to their width. */
function Words({ id, reduce, children }: { id: string; reduce: boolean; children: ReactNode }) {
  const inside = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number>();
  useLayoutEffect(() => {
    const el = inside.current;
    if (!el) return;
    // A width of 0 only means that it is hidden, so the last width stays.
    const look = new ResizeObserver(([e]) => e.contentRect.width && setWidth(e.contentRect.width));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  return (
    <span className={`flex ${reduce ? "" : "transition-[width] duration-[240ms] ease-[cubic-bezier(0.4,0,0.1,1)]"}`} style={{ width }}>
      <span ref={inside} className="grid w-max shrink-0 [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          <motion.span key={id} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
            {children}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

/** Opens and folds away: a share of a grid row, so nothing gets measured. In a column with gaps, `closed` takes the gap back while it is shut and `rest` is its own margin. */
function Fold({ id, reduce, seconds = glide.duration, closed = "0px", rest = "0px", children }: { id?: string; reduce: boolean; seconds?: number; closed?: string; rest?: string; children: ReactNode }) {
  return (
    <motion.div
      id={id}
      className="grid grid-cols-[minmax(0,1fr)] overflow-hidden"
      initial={{ gridTemplateRows: "0fr", marginTop: closed, opacity: 0 }}
      animate={{ gridTemplateRows: "1fr", marginTop: rest, opacity: 1, transition: reduce ? { duration: 0 } : { ...glide, duration: seconds, opacity: comes(reduce).transition } }}
      exit={{ gridTemplateRows: "0fr", marginTop: closed, opacity: 0, transition: reduce ? { duration: 0 } : { ...glide, duration: seconds, opacity: goes(reduce).transition } }}
    >
      <div className="min-h-0 self-start">{children}</div>
    </motion.div>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* The AI mark: an outlined 4-point star, a small filled star and a dot, in violet. */
function AiSparkle({ size = 20, className = "", tone = "text-[#8C59FF] dark:text-[#B4A0FF]" }: { size?: number; className?: string; tone?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden className={`shrink-0 ${tone} ${className}`}>
      <path
        d="M8.88033 4.82409C9.43217 8.42571 11.509 10.5025 15.1106 11.0544C11.509 11.6062 9.43217 13.683 8.88033 17.2846C8.32849 13.683 6.25168 11.6062 2.65007 11.0544C6.25168 10.5025 8.32849 8.42571 8.88033 4.82409Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6334 2.03572C15.8658 3.40089 16.6645 4.19958 18.0297 4.43198C16.6645 4.66437 15.8658 5.46306 15.6334 6.82823C15.401 5.46306 14.6023 4.66437 13.2372 4.43198C14.6023 4.19958 15.401 3.40089 15.6334 2.03572Z"
        fill="currentColor"
      />
      <circle cx="16.2434" cy="14.3655" r="0.915" fill="currentColor" />
    </svg>
  );
}

/** A number that rolls to its new value. */
function Roll({ value, reduce, suffix = "" }: { value: number; reduce: boolean; suffix?: string }) {
  const s = useSpring(value, { stiffness: 180, damping: 26 });
  const text = useTransform(s, (v) => `${Math.round(v).toLocaleString("en-US")}${suffix}`);
  useEffect(() => {
    if (reduce) s.jump(value);
    else s.set(value);
  }, [s, value, reduce]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** Text that cross-fades when its words change; a number in it (a count, the seconds left) changes in place. */
function Fade({ text, reduce, className = "" }: { text: string; reduce: boolean; className?: string }) {
  return (
    <span className={`relative inline-grid min-w-0 ${className}`}>
      {/* wait: the old words leave before the new ones arrive, so the two never sit on top of each other. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text.replace(/\d+/g, "#")}
          className="min-w-0 truncate [grid-area:1/1] @max-[380px]:line-clamp-2 @max-[380px]:whitespace-normal"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ ...goes(reduce), y: reduce ? 0 : -6 }}
          transition={reduce ? { duration: 0 } : { duration: 0.32, delay: 0.08, ease }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function DrawnCheck({ reduce, size = 16 }: { reduce: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="shrink-0">
      <motion.path
        d="M4.2 8.3 6.8 10.8 11.8 5.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.36, ease, delay: 0.08 }}
      />
    </svg>
  );
}

/** One token of the live tail: a word or a line break. */
const tokenize = (s: string) => s.match(/\n|[^\s]+/g) ?? [];

/** The last lines of the output, aligned to the bottom; new words fade in. */
function LiveTail({ output, reduce, muted }: { output: string; reduce: boolean; muted: boolean }) {
  const words = tokenize(output);
  // The cut falls on a line break, so a word less at the top never sets the lines below it anew.
  let start = Math.max(0, words.length - 48);
  while (start > 0 && words[start - 1] !== "\n") start--;
  // A new line glides the ones above it up, as far as it has pushed the last but one word away from the bottom edge (the last one may still grow and wrap).
  const text = useRef<HTMLParagraphElement>(null);
  const last = useRef<{ word: HTMLElement; up: number }>(null);
  useLayoutEffect(() => {
    const el = text.current;
    const word = el?.querySelector<HTMLElement>("span:nth-last-of-type(2)");
    if (!el || !word) return;
    const up = (w: HTMLElement) => el.offsetHeight - w.offsetTop;
    const more = last.current?.word.isConnected ? up(last.current.word) - last.current.up : 0;
    last.current = { word, up: up(word) };
    if (!reduce && more > 0 && more < 66) animate(el, { y: [more, 0] }, { duration: 0.24, ease });
  }, [output, reduce]);
  return (
    <div className="relative h-[66px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_45%)]" aria-hidden>
      <p ref={text} className={`absolute inset-x-0 bottom-0 text-wrap text-[14px] leading-[22px] transition-colors duration-300 ${muted ? "text-fg-subtle" : "text-fg-muted"}`}>
        {words.slice(start).map((w, i) =>
          w === "\n" ? (
            <br key={start + i} />
          ) : (
            <motion.span
              key={start + i}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, ease }}
            >
              {w}{" "}
            </motion.span>
          )
        )}
      </p>
    </div>
  );
}

/** Stages on a rail: done dots fill, the running one breathes in violet, and a violet line fills up to it. */
function StageRail({ stages, stage, status, reduce }: { stages: string[]; stage: number; status: GenerationStatus; reduce: boolean }) {
  const last = stages.length - 1;
  const at = status === "queued" ? -1 : Math.min(stage, last);
  // How far the filled line runs from the first dot's centre to dot i's centre: the first and last dots hug the ends,
  // the others sit in the middle of equal columns, so the line always meets the current dot.
  const reach = (i: number) => (i <= 0 ? "calc(0% - 0px)" : i >= last ? "calc(100% - 14px)" : `calc(${((i + 0.5) / stages.length) * 100}% - 7px)`);
  return (
    <div className="@container">
      <ol className="relative flex items-start justify-between" aria-label="Stages">
        {/* The rail runs between the first and last dot centres. */}
        <span className="absolute left-[7px] right-[7px] top-[6.5px] h-px rounded-full bg-track" aria-hidden />
        <motion.span
          className="absolute left-[7px] top-[6.5px] h-px rounded-full bg-[#5847c9] dark:bg-[#b9afff]"
          initial={false}
          animate={{ width: reach(at) }}
          transition={reduce ? { duration: 0 } : { duration: 0.7, ease }}
          aria-hidden
        />
        {stages.map((s, i) => {
          const done = i < at || (status === "done" && i <= last);
          const running = i === at && status === "generating";
          const stopped = i === at && (status === "failed" || status === "canceled");
          return (
            <li
              key={s}
              className={`relative flex min-w-0 flex-1 flex-col gap-1.5 ${i === 0 ? "items-start" : i === last ? "items-end" : "items-center"}`}
              aria-current={running ? "step" : undefined}
            >
              <span className="relative grid size-3.5 place-items-center">
                {running && !reduce && (
                  // A plain CSS loop: under an AnimatePresence with initial={false} a Motion loop stays on its first frame.
                  <span className="absolute inset-0 rounded-full bg-[#5847c9]/25 motion-reduce:hidden dark:bg-[#b9afff]/30" style={{ animation: "gpping 1.4s ease-out infinite" }} aria-hidden />
                )}
                <motion.span
                  className={`relative grid size-3.5 place-items-center rounded-full transition-colors duration-300 ${
                    done
                      ? "bg-fg text-[var(--inverse-fg)]"
                      : running
                        ? "bg-[#5847c9] dark:bg-[#b9afff]"
                        : stopped
                          ? status === "failed"
                            ? "bg-danger"
                            : "bg-fg-subtle"
                          : "bg-surface shadow-[inset_0_0_0_1px_var(--fg-subtle)]"
                  }`}
                  initial={false}
                  animate={{ scale: running ? 1.12 : 1 }}
                  transition={reduce ? { duration: 0 } : bouncy}
                >
                  {done && <DrawnCheck reduce={reduce} size={12} />}
                </motion.span>
              </span>
              {/* Narrow cards keep only the dots; the running stage is named in the status line. */}
              <span
                className={`hidden max-w-full truncate text-[12px] leading-4 transition-colors duration-300 @[380px]:block ${
                  running ? `font-medium ${violetText}` : done ? "text-fg" : "text-fg-subtle"
                }`}
              >
                {s}
              </span>
              <span className="sr-only">{done ? "done" : running ? "running" : stopped ? "stopped" : "to do"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function GenerationProgress({
  title,
  doneTitle,
  status,
  stages = DEFAULT_STAGES,
  stage = 0,
  progress = 0,
  output = "",
  tokens,
  eta,
  elapsed: elapsedProp,
  queuePosition,
  error,
  outputOpen: openProp,
  defaultOutputOpen = false,
  onOutputOpenChange,
  onCancel,
  onRetry,
  onCopy,
  className = "",
}: GenerationProgressProps) {
  const reduce = useReduce();
  const seat = useSeat();
  const id = useId();
  const [innerOpen, setInnerOpen] = useState(defaultOutputOpen);
  const open = openProp ?? innerOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInnerOpen(v);
    onOutputOpenChange?.(v);
  };

  // Its own clock while generating, when no `elapsed` is given.
  const [ownElapsed, setOwnElapsed] = useState(0);
  const [wasQueued, setWasQueued] = useState(status === "queued");
  if ((status === "queued") !== wasQueued) {
    setWasQueued(status === "queued");
    if (status === "queued") setOwnElapsed(0);
  }
  useEffect(() => {
    if (elapsedProp !== undefined || status !== "generating") return;
    const t = window.setInterval(() => setOwnElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [elapsedProp, status]);
  const elapsed = elapsedProp ?? ownElapsed;

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const copy = () => {
    if (onCopy) onCopy(output);
    else void navigator.clipboard?.writeText(output).catch(() => {});
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  // The second press of a double click answers nothing: the next button already stands where the pressed one was.
  const pressed = useRef(-Infinity);
  const press = (e: MouseEvent, run?: () => void) => {
    if (e.detail && e.timeStamp - pressed.current < 500) return;
    pressed.current = e.timeStamp;
    run?.();
  };

  const last = stages.length - 1;
  const at = Math.min(Math.max(0, stage), last);
  const pct = status === "done" ? 1 : Math.min(1, Math.max(0, progress));
  const running = status === "generating" || status === "queued";
  const stageName = stages[at] ?? "";
  const line =
    status === "queued"
      ? queuePosition
        ? `Queued · ${queuePosition} ahead of you`
        : "Queued · starting soon"
      : status === "generating"
        ? `${stageName} · ${eta !== undefined && eta > 0 ? `about ${Math.ceil(eta)}s left` : "almost done"}`
        : status === "failed"
          ? `Stopped while ${stageName.toLowerCase()}`
          : status === "canceled"
            ? `Canceled at ${stageName.toLowerCase()}`
            : "";
  /** On a narrow card the time left is said in fewer letters. */
  const shortLine = status === "generating" && eta !== undefined && eta > 0 ? `${stageName}\u00a0· ~${Math.ceil(eta)}s left` : line;
  const announce =
    status === "done"
      ? `${doneTitle ?? title}. Done in ${clock(elapsed)}.`
      : status === "failed"
        ? `Failed: ${error ?? "something went wrong"}`
        : status === "canceled"
          ? "Canceled."
          : status === "queued"
            ? "Queued."
            : `${stageName}.`;

  return (
    <section
      aria-labelledby={`${id}-t`}
      // A key that is held down counts once.
      onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}
      className={`w-full max-w-[480px] overflow-hidden rounded-[20px] bg-surface shadow-[var(--shadow-card)] ${className}`}
    >
      <style>{"@keyframes gpshimmer{from{transform:translateX(-100%)}to{transform:translateX(250%)}}@keyframes gpqueue{from{transform:translateX(-110%)}to{transform:translateX(320%)}}@keyframes gpping{from{transform:scale(1);opacity:0.7}to{transform:scale(2.1);opacity:0}}@keyframes gpwiggle{0%,100%{transform:none}33%{transform:rotate(8deg) scale(1.05)}50%{transform:rotate(1deg) scale(1.08)}66%{transform:rotate(-6deg) scale(1.05)}}"}</style>
      {/* Every part that comes, goes or changes its lines eases its own room, so the card's height moves with it. */}
      <div className="@container">
        <div className="pb-2 @[400px]:pb-3">
          <Grow reduce={reduce}>
            <div className="flex items-center gap-3 px-4 pb-2 pt-4 @[400px]:px-5 @[400px]:pt-5">
              {/* The mark: violet sparkle while working, a drawn check when done, the alert when it failed. */}
              <span
                className={`relative grid size-10 shrink-0 place-items-center rounded-[12px] transition-colors duration-300 @max-[320px]:hidden ${
                  status === "done" ? "bg-success-soft text-success-text" : status === "failed" ? "bg-danger-soft text-danger" : "bg-[#eeecfc] dark:bg-[#7c6cf0]/20"
                }`}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={status === "done" ? "done" : status === "failed" ? "failed" : "ai"}
                    className="grid"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ ...goes(reduce), scale: reduce ? 1 : 0.5 }}
                    transition={reduce ? { duration: 0 } : { ...bouncy, delay: 0.08 }}
                  >
                    {status === "done" ? (
                      <DrawnCheck reduce={reduce} size={20} />
                    ) : status === "failed" ? (
                      <CircleAlert size={20} strokeWidth={1.5} />
                    ) : (
                      <span className="grid motion-reduce:animate-none!" style={running && !reduce ? { animation: "gpwiggle 2.4s ease-in-out infinite" } : undefined}>
                        <AiSparkle size={20} tone={violetText} />
                      </span>
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
              <div className="min-w-0 flex-1">
                <p id={`${id}-t`} className="flex min-w-0 text-[15px] font-medium leading-[22px] text-fg">
                  <Fade text={status === "done" ? (doneTitle ?? title) : title} reduce={reduce} />
                </p>
                {/* Title, line and buttons leave within the same 0.1 s, so what comes finds its place before it can be read. */}
                <p className="min-w-0 text-[13px] leading-5 text-fg-muted">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={status === "done" ? "done" : "line"} className="flex w-full min-w-0 items-center gap-1.5" initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                      {status === "done" ? (
                        <span className="min-w-0 truncate" title={tokens !== undefined ? `Done in ${clock(elapsed)}, ${tokens.toLocaleString("en-US")} tokens` : undefined}>
                          Done in <span className="tabular-nums">{clock(elapsed)}</span>
                          {tokens !== undefined && (
                            <span className="@max-[380px]:sr-only">
                              {" · "}
                              <Roll value={tokens} reduce={reduce} suffix=" tokens" />
                            </span>
                          )}
                        </span>
                      ) : (
                        <>
                          <span className="contents @max-[380px]:block @max-[380px]:sr-only">
                            <Fade text={line} reduce={reduce} className={status === "failed" ? "text-danger-text" : ""} />
                          </span>
                          <span aria-hidden className="hidden @max-[380px]:contents">
                            <Fade text={shortLine} reduce={reduce} className={status === "failed" ? "text-danger-text" : ""} />
                          </span>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </p>
              </div>
              {/* The clock leaves and comes with the button beside it, so a wider one doesn't push it aside. */}
              <AnimatePresence mode="wait" initial={false}>
                {status !== "done" && status !== "queued" && (
                  <motion.span key={running ? "clock" : "stopped"} className="hidden shrink-0 text-[13px] tabular-nums text-fg-muted @[400px]:inline" aria-label={`Elapsed ${clock(elapsed)}`} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                    {clock(elapsed)}
                  </motion.span>
                )}
              </AnimatePresence>
              <AnimatePresence mode="wait" initial={false}>
                {running ? (
                  <motion.button key="cancel" ref={seat} type="button" onClick={(e) => press(e, onCancel)} className={secondary} {...swap(reduce)}>
                    Cancel
                  </motion.button>
                ) : status === "failed" || status === "canceled" ? (
                  <motion.button key="retry" ref={seat} type="button" onClick={(e) => press(e, onRetry)} className={status === "failed" ? primary : secondary} {...swap(reduce)}>
                    <RotateCw size={16} strokeWidth={1.5} />
                    {status === "failed" ? "Retry" : "Start again"}
                  </motion.button>
                ) : (
                  <motion.div key="done" className="flex shrink-0 items-center gap-1.5" {...swap(reduce)}>
                    {output && (
                      <button type="button" aria-label={copied ? "Copied" : "Copy output"} title="Copy" onClick={copy} className={iconBtn}>
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span key={copied ? "y" : "n"} className="grid" initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ ...goes(reduce), scale: reduce ? 1 : 0.6 }} transition={reduce ? { duration: 0 } : { ...bouncy, delay: 0.08 }}>
                            {copied ? <Check size={16} strokeWidth={2} className="text-success" /> : <Copy size={16} strokeWidth={1.5} />}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                    )}
                    {output && (
                      <button ref={seat} type="button" aria-expanded={open} aria-controls={`${id}-out`} onClick={() => setOpen(!open)} className={secondary}>
                        <span className="hidden @[360px]:block">
                          <Words id={open ? "hide" : "show"} reduce={reduce}>
                            {open ? "Hide" : "Show"}
                          </Words>
                        </span>
                        <span className="@[360px]:hidden">Output</span>
                        <motion.span className="grid" animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
                          <ChevronDown size={16} strokeWidth={1.5} />
                        </motion.span>
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Grow>

          {/* Working body: the rail, the shimmer bar and the live tail. When the run is done it folds away, and the full
              output takes its place. */}
          <AnimatePresence initial={false}>
            {status !== "done" ? (
              <Fold key="body" reduce={reduce} seconds={0.36}>
                {/* pt-2 leaves room for the running dot's pulse under the header. */}
                <div className="flex flex-col gap-4 px-4 pb-2 pt-2 @[400px]:px-5">
                  <StageRail stages={stages} stage={at} status={status} reduce={reduce} />
                  <div className="flex items-center gap-3">
                    <div
                      role="progressbar"
                      aria-label={title}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={status === "queued" ? undefined : Math.round(pct * 100)}
                      className="relative h-2 flex-1 overflow-hidden rounded-full bg-track"
                    >
                      <AnimatePresence initial={false}>
                        {status === "queued" ? (
                          // Waiting: a faint violet glint drifts along the empty track.
                          <motion.span key="wait" className="absolute inset-0" initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                            <span className={`absolute inset-y-0 left-0 w-1/3 rounded-full bg-[linear-gradient(90deg,transparent,rgb(88_71_201/0.35),transparent)] dark:bg-[linear-gradient(90deg,transparent,rgb(185_175_255/0.4),transparent)] ${reduce ? "hidden" : "motion-safe:animate-[gpqueue_1.6s_ease-in-out_infinite]"}`} />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="bar"
                            className={`absolute inset-y-0 left-0 overflow-hidden rounded-full transition-colors duration-300 ${
                              status === "failed" ? "bg-danger" : status === "canceled" ? "bg-fg-subtle" : "bg-[linear-gradient(90deg,#8f80f0,#5847c9)] dark:bg-[linear-gradient(90deg,#7c6cf0,#b9afff)]"
                            }`}
                            initial={{ opacity: 0, width: "3%" }}
                            animate={{ opacity: 1, width: `${Math.max(pct * 100, 3)}%` }}
                            exit={goes(reduce)}
                            transition={reduce ? { duration: 0 } : { duration: 0.6, ease, opacity: { duration: 0.16, delay: 0.08 } }}
                          >
                            {status === "generating" && !reduce && (
                              <span className="absolute inset-y-0 left-0 w-2/5 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.55),transparent)] motion-safe:animate-[gpshimmer_1.5s_linear_infinite]" />
                            )}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    <span className={`w-10 shrink-0 text-right text-[13px] font-medium motion-safe:transition-colors motion-safe:duration-300 ${status === "queued" ? "text-fg-subtle" : "text-fg"}`}>
                      <Roll value={status === "queued" ? 0 : Math.round(pct * 100)} reduce={reduce} suffix="%" />
                    </span>
                  </div>
                  <AnimatePresence initial={false}>
                    {status === "failed" && error && (
                      <Fold key="error" reduce={reduce} closed="-16px">
                        <p className="flex items-start gap-2 rounded-[14px] bg-danger-soft px-3.5 py-2.5 text-[14px] leading-5 text-danger-text">
                          <CircleAlert size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                          {error}
                        </p>
                      </Fold>
                    )}
                  </AnimatePresence>
                  <div className="relative h-[66px]">
                    <AnimatePresence initial={false}>
                      {status === "queued" || (status === "generating" && !output) ? (
                        // Placeholder lines while nothing is written yet.
                        <motion.div key="wait" className="absolute inset-0 flex flex-col justify-end gap-2.5" aria-hidden initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                          {["w-11/12", "w-4/5", "w-3/5"].map((w) => (
                            <span key={w} className={`h-2.5 rounded-full bg-muted ${w}`} />
                          ))}
                        </motion.div>
                      ) : (
                        <motion.div key="tail" className="absolute inset-0" initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                          <LiveTail output={output} reduce={reduce} muted={status !== "generating"} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <AnimatePresence initial={false}>
                    {tokens !== undefined && status !== "queued" && (
                      <Fold key="count" reduce={reduce} closed="-16px" rest="-4px">
                        <p className="flex items-center gap-1.5 text-[13px] leading-5 text-fg-muted">
                          {/* Narrow cards move the clock down here. */}
                          <span className="tabular-nums @[400px]:hidden">{clock(elapsed)}</span>
                          <span aria-hidden className="@[400px]:hidden">·</span>
                          <AnimatePresence mode="wait" initial={false}>
                            {tokens > 0 ? (
                              <motion.span key="tokens" className="flex items-center gap-1.5" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: reduce ? 0 : 0.16 } }} exit={goes(reduce)}>
                                <Roll value={tokens} reduce={reduce} suffix=" tokens" />
                                <AnimatePresence initial={false}>
                                  {elapsed > 0 && status === "generating" && (
                                    <motion.span key="speed" className="flex items-center gap-1.5" initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                                      <span aria-hidden>·</span>
                                      <Roll value={Math.round(tokens / Math.max(1, elapsed))} reduce={reduce} suffix=" tokens/s" />
                                    </motion.span>
                                  )}
                                </AnimatePresence>
                              </motion.span>
                            ) : (
                              // No "0 tokens · 0 tokens/s" before the first words: the row keeps its place with a plain note.
                              <motion.span key={status === "generating" ? "wait" : "none"} className="text-fg-subtle" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: reduce ? 0 : 0.16 } }} exit={goes(reduce)}>
                                {status === "generating" ? "Waiting for the first tokens" : "No tokens written"}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </p>
                      </Fold>
                    )}
                  </AnimatePresence>
                </div>
              </Fold>
            ) : open && output ? (
              // Done: the full output opens under the summary.
              <Fold key="out" id={`${id}-out`} reduce={reduce} seconds={0.36}>
                <div className="px-4 pb-2 pt-2 @[400px]:px-5">
                  <div tabIndex={0} aria-label="Output" className={`max-h-[200px] overflow-y-auto rounded-[14px] bg-subtle px-4 py-3 text-[14px] leading-[22px] text-fg whitespace-pre-line ${ring}`}>
                    {output}
                  </div>
                </div>
              </Fold>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
    </section>
  );
}
