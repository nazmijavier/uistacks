"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useReducedMotion, useReducedMotionConfig } from "motion/react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";

export interface LeaderboardRow {
  id: string;
  name: string;
  /** Photo URL; without one the first letter shows. */
  avatar?: string;
  /** Under the name, e.g. "Enterprise · West". */
  meta?: string;
  score: number;
  /** Places moved since the last period: 2 is up two, -1 down one, 0 the same. Left out, no arrow. */
  delta?: number;
}

export interface LeaderboardPeriod {
  id: string;
  /** Segmented control text, e.g. "Week". */
  label: string;
  /** In any order; ranked by score, high to low. */
  rows: LeaderboardRow[];
}

export interface LeaderboardProps {
  /** One or more periods; with more than one a segmented control switches them and the rows re-order. */
  periods: LeaderboardPeriod[];
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (id: string) => void;
  /** Your row's id: it gets a "You" pill and stays pinned to the edge while it is scrolled out of view. */
  you?: string;
  /** Card title, e.g. "Top reps". */
  title?: string;
  /** Under the title, e.g. "Deals closed · Stacks CRM". */
  description?: string;
  /** Formats the scores (default 1,284). */
  format?: (value: number) => string;
  /** Read after each score by screen readers, e.g. "deals". */
  scoreLabel?: string;
  /** The list scrolls past this height in px (default 336, about seven rows). */
  maxHeight?: number;
  className?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
const glide = { duration: 0.24, ease: [0.4, 0, 0.1, 1] as const };
// The old one leaves before the new one comes, both in one grid cell.
const comes = (reduce: boolean, delay = 0.08) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
/** The top three: mono medals, darkest first. Numbers in --inverse-fg, solid in every look (--surface is see-through in Glass). */
const MEDAL = [
  "bg-fg text-[var(--inverse-fg)]",
  "bg-[color-mix(in_srgb,var(--fg)_48%,var(--surface))] text-[var(--inverse-fg)]",
  "bg-[color-mix(in_srgb,var(--fg)_16%,var(--surface))] text-fg",
];

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/** Counts from the last shown number to the new one. */
function Rolling({ value, format, reduce }: { value: number; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.6,
      ease,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <>{format(shown)}</>;
}

function Avatar({ row }: { row: LeaderboardRow }) {
  return row.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={row.avatar} alt="" draggable={false} className="size-7 shrink-0 rounded-full object-cover @[360px]:size-8 @max-[340px]:size-6 @max-[270px]:hidden" />
  ) : (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[13px] font-medium text-fg @[360px]:size-8 @max-[340px]:size-6 @max-[340px]:text-[12px] @max-[270px]:hidden">
      {row.name.trim()[0]?.toUpperCase()}
    </span>
  );
}

function Delta({ value, reduce }: { value?: number; reduce: boolean }) {
  const Icon = !value ? Minus : value > 0 ? ArrowUp : ArrowDown;
  const tone = !value ? "text-fg-subtle" : value > 0 ? "text-[var(--success-text)]" : "text-danger-text";
  return (
    // A period without arrows closes their column (its width holds the row's gap), so the scores glide to the edge.
    <motion.span initial={false} animate={{ gridTemplateColumns: value === undefined ? "0fr" : "1fr" }} transition={reduce ? { duration: 0 } : glide} className="-ml-2 grid shrink-0 @[360px]:-ml-3 @max-[270px]:-ml-1.5">
      <span className="flex min-w-0 justify-end">
        {/* Narrow cards keep the faces and drop the delta number (the arrow and the sr-only text stay); the narrowest drop the faces too, so names and teams stay whole. */}
        <span className="grid w-10 shrink-0 justify-items-end @[360px]:w-12 @max-[340px]:w-5.5 @max-[270px]:w-5 text-[12px] font-medium leading-4 tabular-nums [&>*]:col-start-1 [&>*]:row-start-1">
          <AnimatePresence initial={false}>
            {value !== undefined && (
              <motion.span key={value} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)} className={`flex items-center gap-0.5 ${tone}`}>
                <Icon size={14} strokeWidth={1.75} aria-hidden />
                {value !== 0 && <span className="@max-[340px]:hidden">{Math.abs(value)}</span>}
              </motion.span>
            )}
          </AnimatePresence>
          {value !== undefined && <span className="sr-only">{value > 0 ? `, up ${value}` : value < 0 ? `, down ${-value}` : ", no change"}</span>}
        </span>
      </span>
    </motion.span>
  );
}

function RankBadge({ rank, children }: { rank: number; children?: ReactNode }) {
  return (
    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-medium leading-4 tabular-nums ${rank <= 3 ? MEDAL[rank - 1] : "text-fg-muted"}`}>
      {children ?? rank}
    </span>
  );
}

/** One row's content; the list row and the pinned copy share it. In the list the visible rank is a static column
 * (see `Leaderboard`), so ranks don't ride along while the rows re-order; the row keeps a spacer and the sr-only rank. */
function RowBody({ row, rank, you, format, scoreLabel, reduce, rankColumn = false }: { row: LeaderboardRow; rank: number; you: boolean; format: (v: number) => string; scoreLabel?: string; reduce: boolean; rankColumn?: boolean }) {
  return (
    <>
      {rankColumn ? (
        <span className="size-6 shrink-0">
          <span className="sr-only">Rank {rank}</span>
        </span>
      ) : (
        <span className="grid shrink-0 [&>*]:col-start-1 [&>*]:row-start-1">
          <AnimatePresence initial={false}>
            <motion.span key={rank} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
              <RankBadge rank={rank}>
                <span className="sr-only">Rank </span>
                {rank}
              </RankBadge>
            </motion.span>
          </AnimatePresence>
        </span>
      )}
      <Avatar row={row} />
      {/* Every row is 48 px high: on a narrow card a long name takes both lines and the team goes. */}
      <span title={row.meta ? `${row.name}, ${row.meta}` : row.name} className="flex min-w-0 flex-1 flex-col @max-[380px]:max-h-10 @max-[380px]:overflow-hidden">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[14px] font-medium leading-5 text-fg @max-[380px]:line-clamp-2 @max-[380px]:whitespace-normal @max-[380px]:[overflow-wrap:anywhere]">{row.name}</span>
          {you && <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-muted px-2 @max-[270px]:px-1.5 text-[12px] font-medium leading-4 text-fg">You</span>}
        </span>
        {row.meta && <span className="truncate text-[12px] leading-4 text-fg-muted">{row.meta}</span>}
      </span>
      <span className={`shrink-0 text-right text-[14px] leading-5 tabular-nums ${rank <= 3 ? "font-medium text-fg" : "text-fg"}`}>
        <Rolling value={row.score} format={format} reduce={reduce} />
        {scoreLabel && <span className="sr-only"> {scoreLabel}</span>}
      </span>
      <Delta value={row.delta} reduce={reduce} />
    </>
  );
}

export function Leaderboard({
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  you,
  title,
  description,
  format = (v) => Math.round(v).toLocaleString("en-US"),
  scoreLabel,
  maxHeight = 336,
  className = "",
}: LeaderboardProps) {
  const uid = useId().replace(/[^\w-]/g, "");
  const reduce = useReduce();
  const [ownPeriod, setOwnPeriod] = useState(defaultPeriod ?? periods[0]?.id);
  const current = periods.find((p) => p.id === (periodProp ?? ownPeriod)) ?? periods[0];
  const pick = (id: string) => {
    if (periodProp === undefined) setOwnPeriod(id);
    onPeriodChange?.(id);
  };

  const ranked = current.rows.map((row, i) => ({ row, i })).sort((a, b) => b.row.score - a.row.score || a.i - b.i).map((d) => d.row);
  const yourIndex = you ? ranked.findIndex((r) => r.id === you) : -1;

  // A period change re-ranks the list: say who leads now (and your rank), not the whole list.
  const [said, setSaid] = useState("");
  const [seenPeriod, setSeenPeriod] = useState(current.id);
  if (seenPeriod !== current.id) {
    setSeenPeriod(current.id);
    const lead = ranked[0];
    setSaid(lead ? `${current.label}: ${lead.name} leads with ${format(lead.score)}${yourIndex >= 0 ? `. Your rank: ${yourIndex + 1}` : ""}.` : current.label);
  }

  // Your row pins to the top or bottom edge while it is out of the list's view.
  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const yourRef = useRef<HTMLLIElement>(null);
  const [pin, setPin] = useState<"top" | "bottom" | null>(null);
  useEffect(() => {
    const root = scrollRef.current;
    const el = yourRef.current;
    if (!root || !el) {
      setPin(null);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.98) return setPin(null);
        const top = entry.rootBounds?.top ?? root.getBoundingClientRect().top;
        setPin(entry.boundingClientRect.top < top ? "top" : "bottom");
      },
      { root, threshold: [0, 0.5, 0.98, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [you, yourIndex, current.id]);

  // New ranks: a row glides to its place. A row that another one passes on the way leaves first and comes back at its new
  // place, so no two names are read through each other.
  const order = ranked.map((row) => row.id).join("\n");
  const places = useRef<string[]>([]);
  const moves = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const was = places.current;
    const rows = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    places.current = order.split("\n");
    // Where each row is seen right now, also halfway through an earlier move.
    const seen = places.current.flatMap((id, i) => {
      const el = rows.find((row) => row.dataset.id === id);
      if (!el || !was.includes(id)) return [];
      const { transform, opacity } = getComputedStyle(el);
      const y = (was.indexOf(id) - i) * el.offsetHeight + new DOMMatrix(transform).m42;
      return { el, opacity, y, top: i * el.offsetHeight + y };
    });
    moves.current.forEach((move) => move.cancel());
    if (reduce) return;
    let passed = -Infinity;
    moves.current = seen.map(({ el, opacity, y, top }) => {
      const from = `translateY(${y}px)`;
      if (opacity === "1" && top > passed) {
        passed = top;
        return el.animate({ transform: [from, "none"] }, { duration: 300, delay: 80, easing: `cubic-bezier(${glide.ease})`, fill: "backwards" });
      }
      return el.animate(
        [
          { opacity, transform: from },
          { opacity: 0, transform: from, offset: 0.24 },
          { opacity: 0, transform: "none", offset: 0.24 },
          { opacity: 0, transform: "none", offset: 0.62 },
          { opacity: 1, transform: "none" },
        ],
        420
      );
    });
  }, [order, reduce]);

  const jump = () => {
    yourRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    // The pinned copy goes once your row is in view: the list takes its focus.
    scrollRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={`@container w-full min-w-0 rounded-[20px] bg-surface p-5 shadow-[var(--shadow-card)] ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          {title && <p title={title} className="truncate @max-[380px]:line-clamp-2 @max-[380px]:whitespace-normal text-[15px] font-medium leading-5 tracking-[-0.01em] text-fg">{title}</p>}
          {description && <p className="mt-0.5 truncate @max-[380px]:whitespace-normal text-[13px] leading-5 text-fg-muted">{description}</p>}
        </div>
        {periods.length > 1 && (
          <div role="radiogroup" aria-label="Period" className="flex shrink-0 items-center gap-1">
            {periods.map((p, i) => {
              const on = p.id === current.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  data-id={p.id}
                  onClick={() => pick(p.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    const next = periods[(i + (e.key === "ArrowRight" ? 1 : periods.length - 1)) % periods.length];
                    pick(next.id);
                    (e.currentTarget.parentElement?.querySelector(`[data-id="${CSS.escape(next.id)}"]`) as HTMLElement | null)?.focus();
                  }}
                  className={`relative h-7 min-w-11 rounded-full px-3 text-[13px] font-medium leading-5 transition-colors duration-150 ${ring} ${
                    on ? "text-[var(--select-text)]" : "text-fg-muted hover:bg-[color-mix(in_srgb,var(--fg)_5%,transparent)] hover:text-fg"
                  }`}
                >
                  {on && <motion.span layoutId={`${uid}-period`} transition={reduce ? { duration: 0 } : spring} className="absolute inset-0 rounded-full bg-[var(--select-soft)]" />}
                  <span className="relative z-[1]">{p.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative -mx-2 mt-3">
        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label={`${title ?? "Leaderboard"}, ${current.label}`}
          className={`overflow-y-auto overscroll-contain rounded-[12px] px-2 py-1 [scrollbar-width:thin] ${ring}`}
          style={{ maxHeight }}
        >
          {/* Another number of rows: the list opens and closes instead of snapping. */}
          <ol
            ref={listRef}
            className={`relative flex flex-col overflow-clip [overflow-anchor:none] ${reduce ? "" : "transition-[height] delay-[80ms] duration-300 ease-[cubic-bezier(0.4,0,0.1,1)]"}`}
            style={{ height: `${ranked.length * 3}rem` }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {ranked.map((row, i) => {
                const mine = row.id === you;
                return (
                  <motion.li
                    key={row.id}
                    ref={mine ? yourRef : undefined}
                    data-id={row.id}
                    initial={{ opacity: 0 }}
                    animate={comes(reduce, 0.26)}
                    exit={goes(reduce)}
                    aria-current={mine ? "true" : undefined}
                    className={`relative flex h-12 shrink-0 items-center gap-2 rounded-[12px] px-2 @[360px]:gap-3 @max-[270px]:gap-1.5 ${mine ? "bg-subtle" : ""}`}
                  >
                    <RowBody row={row} rank={i + 1} you={mine} format={format} scoreLabel={scoreLabel} reduce={reduce} rankColumn />
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {/* The ranks stay put while the rows glide to their new places. */}
            <li aria-hidden className="pointer-events-none absolute left-2 top-0 flex flex-col">
              <AnimatePresence initial={false}>
                {ranked.map((_, i) => (
                  <motion.span key={i} initial={{ opacity: 0 }} animate={comes(reduce, 0.26)} exit={goes(reduce)} className="flex h-12 items-center">
                    <RankBadge rank={i + 1} />
                  </motion.span>
                ))}
              </AnimatePresence>
            </li>
          </ol>
        </div>

        <AnimatePresence>
          {pin && yourIndex >= 0 && (
            <motion.button
              key="pin"
              type="button"
              onClick={jump}
              aria-label={`Your rank: ${yourIndex + 1}. Scroll to your row.`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: pin === "top" ? -8 : 8 }}
              animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
              exit={{ ...goes(reduce), pointerEvents: "none", y: reduce ? 0 : pin === "top" ? -8 : 8 }}
              transition={{ ...spring, opacity: { duration: reduce ? 0 : 0.1 } }}
              whileTap={{ scale: reduce ? 1 : 0.98 }}
              className={`absolute inset-x-2 z-10 flex h-12 rounded-[12px] bg-surface px-2 text-left shadow-[var(--shadow-overlay)] ${pin === "top" ? "top-1" : "bottom-1"} ${ring}`}
            >
              {/* It covers the row under it before its own words come. */}
              <motion.span initial={{ opacity: 0 }} animate={comes(reduce)} className="flex w-full items-center gap-2 @[360px]:gap-3 @max-[270px]:gap-1.5">
                <RowBody row={ranked[yourIndex]} rank={yourIndex + 1} you format={format} scoreLabel={scoreLabel} reduce={reduce} />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
