"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion, useReducedMotionConfig } from "motion/react";

/** A key that is held down presses once: Enter would press the button again and again. */
const pressOnce = (e: { repeat: boolean; key: string; preventDefault: () => void }) => e.repeat && e.key === "Enter" && e.preventDefault();

export interface DonutSlice {
  /** Legend and centre name, e.g. "Online store". */
  label: string;
  value: number;
}

export interface DonutChartProps {
  /** Three to six slices, in the order they run clockwise from the top. */
  slices: DonutSlice[];
  /** Card title, e.g. "Revenue by channel". */
  title?: string;
  /** Under the title, e.g. "Stacks Shop · October". */
  description?: string;
  /** Under the total in the centre while nothing is picked (default "Total"). */
  totalLabel?: string;
  /** Formats the values (default 1,284). */
  format?: (value: number) => string;
  /** The slice shown with the accent and in the centre (index). Hovering a slice or its legend row sets it too; clicking pins it until it is clicked again or Esc. */
  active?: number | null;
  defaultActive?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Ring box in px (default 168) and ring width (default 20). */
  size?: number;
  thickness?: number;
  className?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
const ink = "var(--series-1)";
/** Mono steps per slice; the picked slice (the first one by default) takes the accent instead. */
const MONO = [44, 32, 23, 16, 11, 7].map((p) => `color-mix(in srgb, var(--fg) ${p}%, var(--surface))`);
/** Space between slices in px, along the ring. */
const GAP = 3;
/** How much a picked slice thickens. */
const GROW = 4;
const comes = (reduce: boolean) => ({ opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.16, delay: 0.08 } });
const goes = (reduce: boolean) => ({ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } });
const r2 = (v: number) => Math.round(v * 1000) / 1000;
const pct = (v: number) => `${v >= 10 || v === 0 ? Math.round(v) : v.toFixed(1)}%`;

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

/**
 * Counts from the last shown number to the new one once `run` is true. The served number is the true one: on screen it
 * stays, further down it counts when it scrolls in.
 */
function Rolling({ value, run, format, reduce }: { value: number; run: boolean; format: (v: number) => string; reduce: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [shown, setShown] = useState(mounted ? 0 : value);
  const from = useRef(shown);
  const waits = useRef(mounted);
  useEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || (r.bottom > 0 && r.top < window.innerHeight)) return;
    waits.current = true;
    from.current = 0;
    setShown(0);
  }, []);
  useEffect(() => {
    if (waits.current && !run) return;
    waits.current = false;
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.6,
      ease,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, run, reduce]);
  return <span ref={ref}>{format(shown)}</span>;
}

/** Eases from the numbers on screen to the new ones, so the marks glide instead of jumping. */
function useTween(target: number[], reduce: boolean) {
  const [shown, setShown] = useState(target);
  const current = useRef(shown);
  const key = target.join(",");
  const first = useRef(true);
  useEffect(() => {
    const to = key ? key.split(",").map(Number) : [];
    if (first.current) {
      first.current = false;
      return;
    }
    const from = current.current;
    const controls = animate(0, 1, {
      duration: reduce ? 0 : 0.6,
      ease,
      onUpdate: (t) => {
        const next = to.map((v, i) => (from[i] ?? v) + (v - (from[i] ?? v)) * t);
        current.current = next;
        setShown(next);
      },
    });
    return () => controls.stop();
  }, [key, reduce]);
  return target.map((v, i) => shown[i] ?? v);
}

/** One slice: a part of the ring, drawn from its start as far as the sweep has come. */
interface Arc {
  key: string;
  share: number;
  color: string;
  on: boolean;
}

/** The ring on its own, so a step of its sweep or of its glide to new numbers draws the slices and not the whole card. */
function Ring({ arcs, run, reduce, label, size, thickness, onEnter, onPick }: { arcs: Arc[]; run: boolean; reduce: boolean; label: string; size: number; thickness: number; onEnter: (i: number) => void; onPick: (i: number) => void }) {
  // One eased sweep from 12 o'clock round the ring; every slice draws its own part of it.
  const [swept, setSwept] = useState(0);
  useEffect(() => {
    if (!run || reduce) return;
    const controls = animate(0, 1, { duration: 1.1, ease, delay: 0.08, onUpdate: setSwept });
    return () => controls.stop();
  }, [run, reduce]);
  const sweep = reduce ? 1 : swept;
  const c = size / 2;
  const r = c - thickness / 2 - GROW / 2;
  const around = 2 * Math.PI * r;
  const gap = arcs.length > 1 ? GAP / around : 0;
  // How much of the ring each slice takes right now, on its way to new numbers. The text always says the real ones.
  const now = useTween(
    arcs.map((a) => a.share),
    reduce
  );
  const starts: number[] = [];
  now.reduce((a, f, i) => {
    starts[i] = a;
    return a + f;
  }, 0);
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block">
      <circle cx={c} cy={c} r={r} fill="none" stroke="color-mix(in srgb, var(--fg) 5%, transparent)" strokeWidth={thickness} />
      {arcs.map(({ key, color, on }, i) => {
        const f = now[i];
        const length = Math.max(0, Math.min(f, Math.max(0, sweep - starts[i])) - (f > gap * 2 ? gap : 0));
        return (
          <g key={key} transform={`rotate(${r2((starts[i] + (f > gap * 2 ? gap / 2 : 0)) * 360 - 90)} ${c} ${c})`}>
            <motion.circle
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke={color}
              strokeLinecap="butt"
              strokeDasharray={`${r2(length * around)} ${r2(around)}`}
              opacity={length > 0 ? 1 : 0}
              style={{ transition: "stroke 160ms ease" }}
              initial={false}
              animate={{ strokeWidth: on ? thickness + GROW : thickness }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 34 }}
              onPointerEnter={() => onEnter(i)}
              onClick={() => onPick(i)}
              className="cursor-pointer"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function DonutChart({
  slices,
  title,
  description,
  totalLabel = "Total",
  format = (v) => Math.round(v).toLocaleString("en-US"),
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  size = 168,
  thickness = 20,
  className = "",
}: DonutChartProps) {
  const reduce = useReduce();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const run = inView || reduce;
  const [own, setOwn] = useState<number | null>(defaultActive);
  const raw = activeProp === undefined ? own : activeProp;
  const n = slices.length;
  const active = raw !== null && raw >= 0 && raw < n ? raw : null;
  const setActive = (i: number | null) => {
    if (activeProp === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // Tab enters the legend once, on the row last used; the arrow keys move inside it.
  const [stop, setStop] = useState(0);
  // A click pins a slice: it stays picked after the pointer or focus leaves, until it is clicked again or Esc.
  const [ownPin, setPin] = useState<number | null>(null);
  const pinned = ownPin !== null && ownPin < n ? ownPin : null;
  const pin = (i: number) => {
    setPin(pinned === i ? null : i);
    setActive(i);
  };

  const total = slices.reduce((a, s) => a + Math.max(0, s.value), 0);
  const share = (v: number) => (total > 0 ? (Math.max(0, v) / total) * 100 : 0);
  const accent = active ?? 0;
  const color = (i: number) => (i === accent ? ink : MONO[Math.min(i, MONO.length - 1)]);
  const summary = `${title ?? "Donut chart"}: ${totalLabel.toLowerCase()} ${format(total)}. ${slices.map((s) => `${s.label} ${format(s.value)}, ${pct(share(s.value))}`).join("; ")}.`;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      buttons.current[(to + n) % n]?.focus();
    } else if (e.key === "Escape") {
      setPin(null);
      setActive(null);
    }
  };

  const picked = active !== null ? slices[active] : null;

  return (
    <div ref={ref} className={`w-full min-w-0 rounded-[20px] bg-surface p-5 shadow-[var(--shadow-card)] ${className}`}>
      {(title || description) && (
        <div className="mb-4 min-w-0">
          {title && <p className="truncate text-[15px] font-medium leading-5 tracking-[-0.01em] text-fg">{title}</p>}
          {description && <p className="mt-0.5 truncate text-[13px] leading-5 text-fg-muted">{description}</p>}
        </div>
      )}
      <div className="@container">
        <div className="grid items-center gap-5 @[25rem]:grid-cols-[auto_minmax(0,1fr)]">
          <div className="relative justify-self-center" style={{ width: size, height: size }} onPointerLeave={() => setActive(pinned)}>
            <Ring
              arcs={slices.map((s, i) => ({ key: keyAt(slices.map((x) => x.label), i), share: share(s.value) / 100, color: color(i), on: active === i }))}
              run={run}
              reduce={reduce}
              label={summary}
              size={size}
              thickness={thickness}
              onEnter={setActive}
              onPick={pin}
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
              {/* 18 px so a six-figure total fits inside the ring, centred. */}
              <span className="whitespace-nowrap text-[18px] font-medium leading-6 tracking-[-0.02em] text-fg tabular-nums">
                <Rolling value={picked ? picked.value : total} run={run} format={format} reduce={reduce} />
              </span>
              {/* Name and share take turns: the old ones leave before the new ones come. */}
              <span className="mt-0.5 grid w-full grid-cols-[minmax(0,1fr)] text-[12px] leading-4 text-fg-muted [&>*]:col-start-1 [&>*]:row-start-1">
                <AnimatePresence initial={false}>
                  <motion.span key={active ?? "total"} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)} className="truncate">
                    {picked ? picked.label : totalLabel}
                  </motion.span>
                </AnimatePresence>
              </span>
              {/* The line of the share opens and closes, so the number above glides instead of hopping. */}
              <motion.span
                initial={false}
                animate={{ gridTemplateRows: picked ? "1fr" : "0fr" }}
                transition={{ duration: reduce ? 0 : 0.24, ease: [0.4, 0, 0.1, 1] }}
                className="grid text-[12px] leading-4 text-fg-subtle tabular-nums"
              >
                <span className="grid min-h-0 justify-items-center self-start [&>*]:col-start-1 [&>*]:row-start-1">
                  <AnimatePresence initial={false}>
                    {picked && (
                      <motion.span key={active} initial={{ opacity: 0 }} animate={comes(reduce)} exit={goes(reduce)}>
                        {pct(share(picked.value))}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.span>
            </div>
          </div>

          <ul aria-label="Slices" className="flex min-w-0 flex-col gap-0.5" onPointerLeave={() => setActive(pinned)}>
            {slices.map((s, i) => {
              const on = active === i;
              return (
                <li key={keyAt(slices.map((x) => x.label), i)} className="min-w-0">
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={pinned === i}
                    aria-label={`${s.label}: ${format(s.value)}, ${pct(share(s.value))}`}
                    onPointerEnter={() => setActive(i)}
                    tabIndex={i === Math.min(stop, n - 1) ? 0 : -1}
                    onFocus={() => {
                      setStop(i);
                      setActive(i);
                    }}
                    onBlur={() => setActive(pinned)}
                    onClick={() => pin(i)}
                    onKeyDown={(e) => {
                      pressOnce(e);
                      onKeyDown(e, i);
                    }}
                    data-focus-ring
                    className={`flex h-9 w-full min-w-0 items-center gap-2.5 rounded-[10px] px-2 text-left text-[13px] leading-5 transition-colors duration-150 ${
                      pinned === i ? "bg-[color-mix(in_srgb,var(--fg)_5%,transparent)]" : ""
                    } ${ring}`}
                  >
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: color(i), transition: "background-color 160ms ease" }} />
                    <span className={`min-w-0 flex-1 truncate transition-colors duration-150 ${on ? "text-fg" : "text-fg-muted"}`}>{s.label}</span>
                    <span aria-hidden className="shrink-0 font-medium text-fg tabular-nums">
                      {format(s.value)}
                    </span>
                    <span aria-hidden className="w-11 shrink-0 text-right text-fg-subtle tabular-nums">
                      {pct(share(s.value))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
