"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion, useReducedMotionConfig } from "motion/react";

const noSubscribe = () => () => {};
/** Reduced motion, read only after hydration so the server and the first client render match. */
function useReduce() {
  const reducedByConfig = useReducedMotionConfig();
  const prefers = Boolean(useReducedMotion() || reducedByConfig);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated && prefers;
}

export interface FilterChipOption {
  value: string;
  label: string;
  /** Rows with this value, shown after the label. */
  count?: number;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  disabled?: boolean;
}

export type FilterChipsSize = "sm" | "md";

export interface FilterChipsProps {
  options: FilterChipOption[];
  /** The selected values. Empty means everything (the All chip is on). */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Several chips at once (toggle buttons) or one at a time (a radio group). */
  multiple?: boolean;
  /** The chip that clears the selection. Pass a string to rename it, or false to hide it. */
  all?: boolean | string;
  /** The count on the All chip. Defaults to the sum of the option counts. */
  allCount?: number;
  /** The text link that clears the selection; it shows while something is selected. False hides it. */
  clearLabel?: string | false;
  size?: FilterChipsSize;
  /** BCP 47 locale for the counts, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  disabled?: boolean;
  /** Names the group for screen readers, e.g. "Filter by stage". */
  "aria-label"?: string;
  className?: string;
}

const spring = { type: "spring", stiffness: 520, damping: 34 } as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--select)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
const ALL = "\u0000all";

const SIZES: Record<FilterChipsSize, { chip: string; text: string; count: string; icon: string; check: number }> = {
  sm: { chip: "h-7 gap-1.5 px-2.5", text: "text-[13px] leading-5", count: "text-[12px] leading-4", icon: "[&_svg]:size-4", check: 14 },
  md: { chip: "h-8 gap-1.5 px-3", text: "text-[13px] leading-5", count: "text-[12px] leading-4", icon: "[&_svg]:size-4", check: 16 },
};

function Check({ size, reduce }: { size: number; reduce: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <motion.path d="M3 8.5 6.5 12 13 4.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: "easeOut", delay: reduce ? 0 : 0.05 }} />
    </svg>
  );
}

/** A chip that no longer fits its line, because a check opens in one before it, leaves there and comes on the next line. The room for a line opens and closes softly. */
function useLines(reduce: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => {
      const chips = [...(el.children as HTMLCollectionOf<HTMLElement>)];
      const top = chips[0]?.offsetTop ?? 0;
      return { room: el.parentElement!.offsetWidth, low: (chips.at(-1)?.offsetTop ?? 0) - top, places: new Map(chips.map((chip) => [chip, { x: chip.offsetLeft, y: chip.offsetTop - top }])) };
    };
    let was = measure();
    let tall = el.offsetHeight;
    let easing: Animation | undefined;
    const look = () => {
      const before = was;
      const running = easing?.playState === "running";
      const from = running ? el.offsetHeight : tall;
      was = measure();
      const changed = was.low !== before.low;
      if (changed) easing?.cancel();
      if (changed || !running) tall = el.offsetHeight;
      // Shown again, or in another width, the lines just break anew.
      if (reduce || !before.room || was.room !== before.room) return;
      const glide = { duration: 240, easing: "cubic-bezier(0.4, 0, 0.1, 1)" };
      if (changed && from !== tall) easing = el.animate({ height: [`${from}px`, `${tall}px`], alignContent: ["start", "start"] }, glide);
      const hops = (chip: HTMLElement, y: number) => y !== (before.places.get(chip)?.y ?? y);
      if (![...was.places].some(([chip, { y }]) => hops(chip, y))) return;
      for (const [chip, to] of was.places) {
        const at = before.places.get(chip);
        if (!at || (at.x === to.x && at.y === to.y)) continue;
        const { transform, opacity } = getComputedStyle(chip);
        const now = new DOMMatrixReadOnly(transform);
        const there = `translate(${at.x + now.e - to.x}px, ${at.y + now.f - to.y}px)`;
        const here = { transform: "none", opacity: 0 };
        // The others on its old line and on its new one close up and make room.
        if (!hops(chip, to.y)) chip.animate({ transform: [there, "none"] }, glide);
        else chip.animate([{ transform: there, opacity }, { transform: there, opacity: 0, offset: 0.25 }, { ...here, offset: 0.25 }, { ...here, offset: 0.6 }, { transform: "none" }], 400);
      }
    };
    const sizes = new ResizeObserver(look);
    const watch = () => {
      for (const chip of el.children) sizes.observe(chip);
      look();
    };
    const kids = new MutationObserver(watch);
    kids.observe(el, { childList: true });
    watch();
    return () => {
      sizes.disconnect();
      kids.disconnect();
    };
  }, [reduce]);
  return root;
}

/**
 * One press counts once. When it puts something else under the pointer, or closes what covered it, the second half of a
 * double press doesn't reach that: a quick press only counts while the control of the one before still stands there. And
 * Enter doesn't repeat while it is held, nor count twice when the first one moved the focus, so what gets the focus next
 * isn't pressed too.
 */
function useOnePress(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let last = { on: null as Element | null, here: false, at: 0, x: 0, y: 0 };
    const press = (e: globalThis.MouseEvent) => {
      if (!e.detail || !e.isTrusted) return; // a key or a script
      const el = e.target as Element;
      const here = !!root.current?.contains(el);
      const { on, at, x, y } = last;
      const quick = e.timeStamp - at < 500 && Math.hypot(e.clientX - x, e.clientY - y) < 20;
      if (on && (here || last.here) && quick && !on.contains(el) && !on.contains(document.elementFromPoint(x, y))) {
        e.preventDefault();
        e.stopPropagation();
      } else if (e.type === "click") {
        last = { on: el.closest("a, button, input, label, [role]") ?? el, here, at: e.timeStamp, x: e.clientX, y: e.clientY };
      }
    };
    let enter = { on: null as Element | null, here: false, at: 0 };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Enter") return void (enter.on = null);
      const el = e.target as Element;
      const here = !!root.current?.contains(el);
      const moved = enter.on !== null && el !== enter.on && e.timeStamp - enter.at < 300;
      if ((here || enter.here) && (e.repeat ? !(el === enter.on && el.tagName === "TEXTAREA") : moved)) {
        e.preventDefault();
        e.stopPropagation();
      } else if (!e.repeat) enter = { on: el, here, at: e.timeStamp };
    };
    const off = new AbortController();
    const to = { capture: true, signal: off.signal };
    window.addEventListener("mousedown", press, to);
    window.addEventListener("click", press, to);
    window.addEventListener("keydown", key, to);
    // The press may take the whole card away, so this listens for a moment longer.
    return () => void setTimeout(() => off.abort(), 500);
  }, [root]);
}

export function FilterChips({
  options,
  value,
  defaultValue,
  onValueChange,
  multiple = true,
  all = true,
  allCount,
  clearLabel = "Clear",
  size = "md",
  locale = "en-US",
  disabled = false,
  "aria-label": ariaLabel = "Filters",
  className = "",
}: FilterChipsProps) {
  const reduce = useReduce();
  const s = SIZES[size];
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const selected = value ?? own;
  const on = new Set(selected);
  const root = useLines(reduce);
  useOnePress(root);
  const chips = useRef(new Map<string, HTMLButtonElement>());
  const [focusKey, setFocusKey] = useState<string | null>(null);

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const toggle = (v: string) => {
    if (v === ALL) return commit([]);
    // one at a time: a second click goes back to All, or keeps the choice when there is no All chip
    if (!multiple) return commit(on.has(v) ? (all === false ? selected : []) : [v]);
    commit(on.has(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  };

  const allLabel = all === false ? null : typeof all === "string" ? all : "All";
  const total = allCount ?? (options.some((o) => o.count !== undefined) ? options.reduce((n, o) => n + (o.count ?? 0), 0) : undefined);
  const items: (FilterChipOption & { key: string })[] = [
    ...(allLabel ? [{ value: ALL, key: ALL, label: allLabel, count: total }] : []),
    ...options.map((o) => ({ ...o, key: o.value })),
  ];
  const isOn = (k: string) => (k === ALL ? selected.length === 0 : on.has(k));
  const enabled = items.filter((o) => !o.disabled && !disabled);
  // One chip is in the Tab order: the last focused, else the first selected, else the first.
  const tabKey =
    (focusKey && enabled.some((o) => o.key === focusKey) ? focusKey : null) ?? enabled.find((o) => isOn(o.key))?.key ?? enabled[0]?.key;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const i = enabled.findIndex((o) => o.key === key);
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % enabled.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + enabled.length) % enabled.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? enabled.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = enabled[to].key;
    setFocusKey(next);
    chips.current.get(next)?.focus();
    // a radio group selects as focus moves
    if (!multiple && next !== ALL) commit([next]);
    else if (!multiple && next === ALL) commit([]);
  };

  const showClear = clearLabel !== false && selected.length > 0 && !disabled;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 };

  return (
    <div
      ref={root}
      role={multiple ? "group" : "radiogroup"}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={`flex flex-wrap items-center gap-2 ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {items.map((o) => {
        const active = isOn(o.key);
        const off = disabled || o.disabled;
        return (
          <motion.button
            key={o.key}
            ref={(el) => {
              if (el) chips.current.set(o.key, el);
              else chips.current.delete(o.key);
            }}
            type="button"
            layout={reduce ? false : "position"}
            transition={spring}
            role={multiple ? undefined : "radio"}
            aria-pressed={multiple ? active : undefined}
            aria-checked={multiple ? undefined : active}
            disabled={off}
            tabIndex={o.key === tabKey ? 0 : -1}
            whileTap={{ scale: reduce || off ? 1 : 0.96 }}
            onFocus={() => setFocusKey(o.key)}
            onKeyDown={(e) => onKeyDown(e, o.key)}
            onClick={() => toggle(o.key)}
            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-150 disabled:cursor-not-allowed ${s.chip} ${s.text} ${s.icon} ${
              active
                ? "bg-select-soft text-select-text"
                : `bg-surface text-fg shadow-[inset_0_0_0_1px_var(--border)] ${off ? "opacity-50" : "hover:bg-subtle"}`
            } ${ring}`}
          >
            {/* multi select: a check draws in on the chip; the row reflows around it */}
            <AnimatePresence initial={false}>
              {multiple && active && o.key !== ALL && (
                <motion.span
                  key="check"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}
                  animate={{ opacity: 1, width: s.check, marginRight: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, width: 0, marginRight: -6 }}
                  // It never opens wider than it stays: half a pixel more could put the chip on the next line for a moment.
                  transition={reduce ? { duration: 0 } : { ...spring, damping: 46 }}
                  className="flex shrink-0"
                >
                  <Check size={s.check} reduce={reduce} />
                </motion.span>
              )}
            </AnimatePresence>
            {o.icon && <span className={`flex shrink-0 ${active ? "" : "text-fg-muted"}`}>{o.icon}</span>}
            <span>{o.label}</span>
            {o.count !== undefined && (
              <span className={`tabular-nums ${s.count} ${active ? "" : "text-fg-subtle"}`}>{o.count.toLocaleString(locale)}</span>
            )}
          </motion.button>
        );
      })}
      <AnimatePresence initial={false}>
        {showClear && (
          <motion.button
            key="clear"
            type="button"
            layout={reduce ? false : "position"}
            initial={pop}
            animate={{ opacity: 1, scale: 1 }}
            exit={pop}
            transition={reduce ? { duration: 0 } : spring}
            onClick={() => {
              commit([]);
              // focus goes to the All chip (or the first chip) so the keyboard stays in the group
              const first = items[0]?.key;
              if (first) {
                setFocusKey(first);
                requestAnimationFrame(() => chips.current.get(first)?.focus());
              }
            }}
            className={`inline-flex ${size === "sm" ? "h-7" : "h-8"} shrink-0 items-center rounded-full px-1.5 text-[13px] font-medium leading-5 text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline ${ring}`}
          >
            {clearLabel}
            <span className="sr-only"> filters</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
